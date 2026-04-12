import json
from collections import defaultdict
from dataclasses import dataclass
from typing import Any, Dict, List, Set, Tuple

from psycopg import Connection, Cursor

from api.constants import (
    DELETE_MEMBERS_BY_TREE_ID_QUERY,
    INSERT_MEMBER_QUERY,
    INSERT_RELATIONSHIP_MAP_QUERY,
    RETRIEVE_ALL_TREES_QUERY,
    RETRIEVE_MEMBER_BY_ID_QUERY,
    RETRIEVE_MEMBERS_IDS_BY_TREE_ID_QUERY,
    RETRIEVE_RELATIONSHIP_MAP_BY_ID_QUERY,
    UPDATE_MEMBER_PARENTS_AND_PARTNERS_QUERY,
    UPDATE_TREE_QUERY,
)
from api.exceptions import (
    BadRequestException,
    EntityNotFoundException,
    MemberIsAncestorAndDescendantException,
)
from api.models.member import Member
from api.models.tree import Tree
from api.utils import flatten_dict


@dataclass
class TreeService:
    conn: Connection
    cursor: Cursor

    def create_tree(self, tree: Tree) -> int:
        """
        Used to add the members and the relationship map string in the db
        """
        return self._save_full_tree(tree)

    def update_tree(self, tree_id: int, tree: Tree) -> int:
        """
        Update an existing tree by clearing old members and re-saving them.
        """
        with self.conn.transaction():
            # Clear existing members for this tree
            self.cursor.execute(DELETE_MEMBERS_BY_TREE_ID_QUERY, (tree_id,))
            self._save_full_tree(tree, tree_id)

            # Re-save the tree with new members/structure
        return tree_id

    def get_members_in_tree(self, tree_id: int) -> List[int]:
        res = self.cursor.execute(
            RETRIEVE_MEMBERS_IDS_BY_TREE_ID_QUERY, (tree_id,)
        ).fetchall()
        return [row[0] for row in res]

    def list_trees(self) -> List[Dict[str, Any]]:
        """
        List all trees available in the database.
        """
        self.cursor.execute(RETRIEVE_ALL_TREES_QUERY)
        rows = self.cursor.fetchall()
        return [{"id": row[0], "name": row[1]} for row in rows]

    def _save_full_tree(self, tree: Tree, tree_id: int | None = None) -> int:
        members_ids = flatten_dict(tree.relationship_tree)
        members_real_ids: Dict[int, int] = {}
        TreeService.clean_tree_members(tree, members_ids)

        if not members_ids:
            raise BadRequestException(
                "The relationship tree must have at least two related members in it."
            )

        with self.conn.transaction():
            members_real_ids = {
                id: self._save_new_member(id, tree) for id in members_ids if id
            }
            # update the members map keys with the real ids
            tree.members = {m.id: m for _, m in tree.members.items()}
            reverse_ids = {db_id: o_id for o_id, db_id in members_real_ids.items()}

            tree.relationship_tree = TreeService.udpate_relationship_tree_with_real_ids(
                tree.relationship_tree, members_real_ids
            )

            if tree.ancestor_id:
                TreeService.verify_members_relationship_map(
                    tree.relationship_tree,
                    members_real_ids[tree.ancestor_id],
                    tree.members,
                    reverse_ids,
                )
            else:
                raise BadRequestException("Ancestor id must be provided!")

            if tree_id is None:
                tree_id = self._save_relationship_map(
                    tree.name, json.dumps(tree.relationship_tree)
                )
            else:
                self.cursor.execute(
                    UPDATE_TREE_QUERY,
                    (tree.name, json.dumps(tree.relationship_tree), tree_id),
                )

            TreeService.ensure_mutual_partnerships(tree)

            # we update the members with the actual ids of other related members
            for id in members_ids:
                real_id = members_real_ids[id]
                self._update_member_partners_and_children(real_id, tree)

                self._update_children_parent_reference(real_id, tree)

            for id in members_ids:
                real_id = members_real_ids[id]
                partners_json_format = json.dumps(tree.members[real_id].partners)
                member = tree.members[real_id]
                father = member.father
                mother = member.mother
                self.cursor.execute(
                    UPDATE_MEMBER_PARENTS_AND_PARTNERS_QUERY,
                    (
                        not father and not mother and member.isBloodRelative,
                        father,
                        mother,
                        partners_json_format,
                        tree_id,
                        members_real_ids[id],
                    ),
                )

        return tree_id

    def retrieve_tree(self, tree_id: int) -> Tree:
        """
        Retrieve the tree from the db and decode it to update the relationship_tree and members attributes of the Tree instance.
        """
        res = self._retrieve_tree(tree_id)
        name = res[0]
        # Ensure keys and values in the relationship tree are integers
        raw_rel_tree = res[1]
        relationship_tree: Dict[int, Dict[int, List[int]]] = {
            int(m_id): {
                int(p_id): [int(c_id) for c in c_list if (c_id := c) is not None]
                for p_id, c_list in partners.items()
            }
            for m_id, partners in raw_rel_tree.items()
        }

        members: Dict[int, Member] = {}
        ancestor_id = -1
        for member_id in flatten_dict(relationship_tree):
            member = self._retrieve_member(member_id)
            if member.isAncestor and member.isBloodRelative:
                ancestor_id = member_id
            members[member_id] = member

        return Tree(relationship_tree, members, ancestor_id, name=name)

    def _save_relationship_map(self, name: str | None, relationship_map: str) -> int:
        res = self.cursor.execute(
            INSERT_RELATIONSHIP_MAP_QUERY, (name, relationship_map)
        ).fetchone()
        if not res:
            raise Exception("Could not save the tree!")
        return res[0]

    def _retrieve_tree(self, tree_id: int) -> Tuple[str, Dict]:
        res = self.cursor.execute(
            RETRIEVE_RELATIONSHIP_MAP_BY_ID_QUERY, (tree_id,)
        ).fetchone()
        if not res:
            raise EntityNotFoundException(f"No tree found with id #{tree_id}")
        return res

    def _retrieve_member(self, member_id: int) -> Member:
        res = self.cursor.execute(RETRIEVE_MEMBER_BY_ID_QUERY, (member_id,)).fetchone()
        if not res:
            raise EntityNotFoundException(
                f"Cannot found detail for member #{member_id}!"
            )
        return Member.from_tuple(res)

    def _save_new_member(self, member_id: int, tree: Tree):
        member = tree.members.get(member_id)
        relatives = tree.get_blood_relatives()

        if not member:
            raise Exception(f"No detail provided for the member with id #{member_id}.")

        member.isBloodRelative = member_id in relatives
        row_id = self.cursor.execute(
            INSERT_MEMBER_QUERY, member.to_sql_tuple_for_new_member()
        ).fetchone()

        if not row_id:
            raise Exception("Insertion went bad")

        tree.members[member_id].id = row_id[0]
        return row_id[0]

    def _update_member_partners_and_children(self, id: int, tree: Tree):
        tree.members[id].partners = tree.relationship_tree.get(id, {})

    def _update_children_parent_reference(self, parent: int, tree: Tree):
        member = tree.members[parent]
        for partner, children in member.partners.items():
            for child in children:
                if not tree.members.get(child):
                    raise EntityNotFoundException(
                        f"Reference of member #{child} was defined as child of member #{parent} but no detail provided for it."
                    )
                if member.gender == "F":
                    tree.members[child].mother = member.id
                    tree.members[child].father = partner
                elif member.gender == "M":
                    tree.members[child].father = member.id
                    tree.members[child].mother = partner

    @classmethod
    def clean_tree_members(cls, tree: Tree, members_list: Set[int]):
        tree.members = {id: m for id, m in tree.members.items() if id in members_list}
        for id, m in tree.members.items():
            m.father = None
            m.mother = None
            tree.members[id] = m

    @classmethod
    def udpate_relationship_tree_with_real_ids(
        cls,
        relationship_tree: Dict[int, Dict[int, List[int]]],
        real_ids: Dict[int, int],
    ) -> Dict[int, Dict[int, List[int]]]:

        return {
            real_ids[m]: {
                real_ids[p]: [] if not children else [real_ids[c] for c in children]
                for p, children in partners.items()
            }
            for m, partners in relationship_tree.items()
        }

    @classmethod
    def ensure_mutual_partnerships(cls, tree: Tree):
        partners_relations: Dict[int, Dict[int, List[int]]] = defaultdict(dict)
        for m, partners in tree.relationship_tree.items():
            for p, ch in partners.items():
                partners_relations[p][m] = ch

        for p, partners in partners_relations.items():
            if p not in tree.relationship_tree:
                tree.relationship_tree[p] = partners
            else:
                tree.relationship_tree[p].update(partners)

    @classmethod
    def verify_members_relationship_map(
        cls,
        relationship_tree: Dict[int, Dict[int, List[int]]],
        ancestor: int,
        members: Dict[int, Member],
        reverse_ids: Dict[int, int],
    ) -> None:
        root = relationship_tree.get(ancestor)
        if not root:
            raise Exception("The members provided must contain the root/ancestor")
        visited: Set[int] = set()
        TreeService.verify_tree(
            ancestor, relationship_tree, visited, members, reverse_ids
        )
        for k in relationship_tree:
            if visited and k not in visited:
                TreeService.verify_tree(
                    k, relationship_tree, visited, members, reverse_ids
                )

    @classmethod
    def verify_tree(
        cls,
        member: int,
        relationship_tree: Dict[int, Dict[int, List[int]]],
        visited: Set[int],
        members: Dict[int, Member],
        reverse_ids: Dict[int, int],
    ) -> None:
        visited.add(member)
        curr_member = relationship_tree.get(member)
        if curr_member:  # has a partner
            for partner, children in relationship_tree[member].items():
                if children:
                    for child in children:
                        if child not in visited:
                            TreeService.verify_tree(
                                child, relationship_tree, visited, members, reverse_ids
                            )
                        else:
                            m = members.get(child)
                            name = (
                                f"{m.first_name} {m.last_name or ''}".strip()
                                if m
                                else None
                            )
                            raise MemberIsAncestorAndDescendantException(
                                child, reverse_ids.get(child), name
                            )
