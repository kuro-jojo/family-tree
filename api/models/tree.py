from dataclasses import dataclass
from itertools import chain

from typing import Dict, List, Set


from api.models.member import Member


@dataclass
class Tree:
    relationship_tree: Dict[int, Dict[int, List[int]]]
    members: Dict[int, Member]
    ancestor_id: int | None = None
    encoded_tree: str | None = None
    name: str | None = None

    def get_blood_relatives(self) -> Set[int]:
        parents = self.relationship_tree.keys()
        children = chain.from_iterable(
            ch
            for _, partners in self.relationship_tree.items()
            for ch in partners.values()
        )
        return set(chain(parents, children))
