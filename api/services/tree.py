from collections import defaultdict
from dataclasses import dataclass
import json
import re
from typing import Any, Dict, List, Set, Tuple

from psycopg import Connection, Cursor

from api.constants import (
    ENCODED_TREE_PATTERN,
    INSERT_ENCODED_TREE_QUERY,
    INSERT_MEMBER_QUERY,
    RETRIEVE_ALL_TREES_QUERY,
    RETRIEVE_ENCODED_TREE_BY_ID_QUERY,
    RETRIEVE_MEMBER_BY_ID_QUERY,
    UPDATE_MEMBER_PARENTS_AND_PARTNERS_QUERY,
    UPDATE_TREE_QUERY,
)
from api.exceptions import (
    BadRequestException,
    MemberIsAncestorAndDescendantException,
    EntityNotFoundException,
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
        Used to add the members and the encoded tree string in the db
        """
        return self._save_full_tree(tree)

    def update_tree(self, tree_id: int, tree: Tree) -> int:
        """
        Update an existing tree by clearing old members and re-saving them.
        """
        with self.conn.transaction():
            # Clear existing members for this tree
            self.cursor.execute(
                "DELETE FROM members WHERE tree_id=%s;",
                (tree_id,)
            )
            # Re-save the tree with new members/structure
            self._save_full_tree(tree, tree_id=tree_id)
        return tree_id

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
            raise BadRequestException("The relationship tree must have at least two related members in it.")
        
        with self.conn.transaction():
            members_real_ids = {
                id: self._save_new_member(id, tree)
                for id in members_ids if id
            }
            # update the members map keys with the real ids
            tree.members = {m.id: m for _, m in tree.members.items()}

            tree.relationship_tree = TreeService.udpate_relationship_tree_with_real_ids(
                tree.relationship_tree, members_real_ids
            )

            if tree.ancestor_id:
                tree.encoded_tree = (
                    TreeService.encode_tree_from_members_relationship_map(
                        tree.relationship_tree,
                        members_real_ids[tree.ancestor_id],
                    )
                )
            else:
                raise BadRequestException("Ancestor id must be provided!")

            if tree_id is None:
                tree_id = self._save_encoded_tree(tree.name, tree.encoded_tree)
            else:
                self.cursor.execute(
                    UPDATE_TREE_QUERY,
                    (tree.name, tree.encoded_tree, tree_id)
                )

            TreeService.ensure_mutual_partnerships(tree)

            # we update the members with the actual ids of other related members and add the encoded tree id
            for id in members_ids:
                real_id = members_real_ids[id]
                self._update_member_partners_and_children(real_id, tree)

                self._update_children_parent_reference(real_id, tree)
                partners_json_format = json.dumps(tree.members[real_id].partners)
                father = tree.members[real_id].father
                mother = tree.members[real_id].mother
                self.cursor.execute(
                    UPDATE_MEMBER_PARENTS_AND_PARTNERS_QUERY,
                    (
                        not father and not mother,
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
        encoded_tree = res[1]

        relationship_tree = TreeService.decode_tree(encoded_tree)

        members: Dict[int, Member] = {}
        ancestor = -1
        for member_id in flatten_dict(relationship_tree):
            member = self._retrieve_member(member_id)
            if member.isAncestor and member.isBloodRelative:
                ancestor = member_id
            members[member_id] = member

        return Tree(relationship_tree, members, ancestor, encoded_tree, name=name)

    def _save_encoded_tree(self, name: str | None, encoded_tree: str) -> int:
        res = self.cursor.execute(
            INSERT_ENCODED_TREE_QUERY, (name, encoded_tree)
        ).fetchone()
        if not res:
            raise Exception("Could not save the tree!")
        return res[0]

    def _retrieve_tree(self, tree_id: int) -> Tuple[str, str]:
        res = self.cursor.execute(
            RETRIEVE_ENCODED_TREE_BY_ID_QUERY, (tree_id,)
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
    def encode_tree_from_members_relationship_map(
        cls, relationship_tree: Dict[int, Dict[int, List[int]]], ancestor: int
    ) -> str:
        root = relationship_tree.get(ancestor)
        if not root:
            raise Exception(
                "The members provided must contain the root/ancestor"
            )
        visited: Set[int] = set()
        tree = TreeService.encode_tree(ancestor, relationship_tree, visited)
        for k in relationship_tree:
            if visited and k not in visited:
                tree += TreeService.encode_tree(k, relationship_tree, visited)
        return tree

    @classmethod
    def encode_tree(
        cls,
        member: int,
        relationship_tree: Dict[int, Dict[int, List[int]]],
        visited: Set[int],
    ) -> str:
        tree = ""
        if len(visited) > 0:
            tree += ","
        visited.add(member)
        curr_member = relationship_tree.get(member)
        if curr_member:  # has a partner
            tree += f"{member}#{len(curr_member)}"
            for partner, children in relationship_tree[member].items():
                tree += f",{partner}"
                if not children:
                    tree += "/"
                else:
                    for child in children:
                        if child not in visited:
                            tree += TreeService.encode_tree(
                                child, relationship_tree, visited
                            )
                        else:
                            raise MemberIsAncestorAndDescendantException(child)
        else:
            tree += f"{member}#0"

        return tree

    @classmethod
    def decode_tree(cls, encoded_tree: str):
        TreeService.validate_encoded_tree(encoded_tree)

        split_tree = encoded_tree.split(",")
        relationship_tree: Dict[int, Dict[int, List[int]]] = {}
        partners: List[int] = []
        ms: List[int] = []

        curr_member_id = -1
        last_part = -1
        for s in split_tree:
            prev_member_id = ms[-1] if len(ms) > 0 else -1
            separator = s.find("#")
            if separator != -1:  # it is a member not a partner
                curr_member_id = int(s[:separator])
                if (
                    prev_member_id > 0 and last_part > 0
                ):  # check if current member is children of previous one
                    relationship_tree[prev_member_id][last_part].append(curr_member_id)
                p = int(s[separator + 1 : :])  # get the nb of partners
                if p > 0:
                    relationship_tree[curr_member_id] = {}
                    ms.append(curr_member_id)
                    partners.append(p)
                else:
                    if last_part == -1:  # last_part = -1 => this member has no parent
                        relationship_tree[curr_member_id] = {}

                    curr_member_id = prev_member_id
            elif prev_member_id > 0:  # it is a partner
                if (
                    partners[-1] > 0
                ):  # if the current member (not partner) has partners left
                    partners[-1] -= 1
                else:
                    partners.pop()
                    ms.pop()
                    if len(partners) == 0:
                        raise BadRequestException(
                            "The tree is malformed. Too many partners."
                        )
                    partners[-1] -= 1

                prev_member_id = ms[-1]
                separator = s.find("/")
                if separator != -1:
                    last_part = -1
                    part = int(s[:separator])
                else:
                    last_part = part = int(s)
                relationship_tree[prev_member_id][part] = []

        return relationship_tree

    @classmethod
    def validate_encoded_tree(cls, encoded_tree: str):
        if encoded_tree and not re.match(
            ENCODED_TREE_PATTERN, encoded_tree.replace(" ", "")
        ):
            raise Exception(
                f"The encoded tree is not valid. Should match the following regex {ENCODED_TREE_PATTERN}"
            )
