from collections import defaultdict
from dataclasses import dataclass
import json
import re
from typing import Dict, List, Set

from psycopg import Connection, Cursor

from api.constants import (
    ENCODED_TREE_PATTERN,
    INSERT_ENCODED_TREE_QUERY,
    INSERT_MEMBER_QUERY,
    RETRIEVE_ENCODED_TREE_BY_ID_QUERY,
    RETRIEVE_MEMBER_BY_ID_QUERY,
    UPDATE_MEMBER_PARENTS_AND_PARTNERS_QUERY,
)
from api.exceptions import (
    MalformedTreeException,
    MemberIsAncestorAndDescendantException,
    MemberNotFoundException,
)
from api.models.member import Member
from api.models.tree import Tree
from api.utils import flatten_dict


@dataclass
class TreeService:
    conn: Connection
    cursor: Cursor

    def create_tree(self, tree: Tree):
        """
        Used to add the members and the encoded tree string in the db
        """
        """
        Used to add the members and the encoded tree string in the db
        """
        members_ids = flatten_dict(tree.relationship_tree)
        members_real_ids: Dict[int, int] = {}
        TreeService.clean_tree_members(tree, members_ids)

        with self.conn.transaction():
            for id in members_ids:
                members_real_ids[id] = self._save_new_member(id, tree)

            # update the members map keys with the real ids
            tree.members = {m.id: m for _, m in tree.members.items()}

            tree.relationship_tree = TreeService.udpate_relationship_tree_with_real_ids(
                tree.relationship_tree, members_real_ids
            )

            tree.encoded_tree = TreeService.encode_tree_from_members_relationship_map(
                tree.relationship_tree,
                members_real_ids[tree.ancestor],
            )

            tree_id = self._save_encoded_tree(tree.encoded_tree)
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

        return tree.encoded_tree

    def retrieve_tree(self, tree_id: int) -> Tree:
        """
        Retrieve the tree from the db and decode it to update the relationship_tree and members attributes of the Tree instance.


        """
        encoded_tree = self._retrieve_encoded_tree(tree_id)

        relationship_tree = TreeService.decode_tree(encoded_tree)

        members: Dict[int, Member] = {}
        ancestor = -1
        for member_id in flatten_dict(relationship_tree):
            member = self._retrieve_member(member_id)
            if member.isAncestor and member.isBloodRelative:
                ancestor = member_id
            members[member_id] = member

        return Tree(relationship_tree, members, ancestor, encoded_tree)

    def _save_encoded_tree(self, encoded_tree: str) -> int:
        res = self.cursor.execute(INSERT_ENCODED_TREE_QUERY, (encoded_tree,)).fetchone()
        if not res:
            raise Exception("Insertion went bad")
        return res[0]

    def _retrieve_encoded_tree(self, tree_id: int) -> str:
        res = self.cursor.execute(
            RETRIEVE_ENCODED_TREE_BY_ID_QUERY, (tree_id,)
        ).fetchone()
        if not res:
            raise Exception(f"No tree found with id #{tree_id}")
        return res[0]

    def _retrieve_member(self, member_id: int) -> Member:
        res = self.cursor.execute(RETRIEVE_MEMBER_BY_ID_QUERY, (member_id,)).fetchone()
        if not res:
            raise MemberNotFoundException(
                f"Cannot found detail for member #{member_id}!"
            )
        return Member.from_tuple(res)

    def _save_new_member(self, member_id: int, tree: Tree):
        """
        Save a member in the db, then update the member with the actual ids of his/her relatives (partners and children) if they exist in the members details. This is needed to be able to update the parent reference of the children (mother and father) in the db.

        member_id: int the id of the member to save
        tree: Tree the tree instance that contains the details of the members and the relationship tree
        """
        member = tree.members.get(member_id)
        relatives = tree.get_blood_relatives()

        if not member:
            raise Exception(f"No detail provided for the member with id #{member_id}.")

        member.isBloodRelative = member_id in relatives
        member.isAncestor = (
            member_id == tree.ancestor or tree.ancestor in member.partners
        )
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
                    raise MemberNotFoundException(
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
        """
        if a partnership is recorded on one side, it must be recorded on the other.

        By default only the blood related members are expected listed as key in the relationship map.
        """

        partners_relations: Dict[int, Dict[int, List[int]]] = defaultdict(dict)
        for m, partners in tree.relationship_tree.items():
            for p, ch in partners.items():
                partners_relations[p][m] = ch

        # we merge back the partners in the inital relationship_tree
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
                "The members provided must contain the root/ancestor (default is '-1')"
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
        """
        Take a dictionary that contains for each member (only blood relatives excluding partners to avoid duplication) his/her partners and the children associated

        relationship_tree: Dict[int, Dict[int, List[int]]]  The dictionary of members
        member: int the current member we are working on

        Returns:
            The encoded tree.

        Example:
            relationship_tree =  {1: {2: [7], 3: [4, 5, 6]}, 7: {8: [9]}, 6: {10: [11]}}
            member = 1 # meaning the member 1 is the ancestor of this tree

            encode_tree(relationship_tree, member) => 1#2,2,7#1,8,9#0,3,4#0,5#0,6#1,10,11#0

            Explanation :
                After each member id (that's a blood relative) we use the # indicator follows by his/her number of partners (1#2).
                It's then followed by a partner id, theirs child -- recursively if this child has a partner we do the previous otherwise we said 9#0.
        """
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
        """
        encoded_tree: str The encoded tree

        Returns:
            The relationship tree as a dictionary and the list of members that consitute the tree.
        """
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
                        raise MalformedTreeException(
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
