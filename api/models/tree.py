from dataclasses import dataclass
from itertools import chain

from typing import Dict, List, Optional, Set


from api.models.member import Member


@dataclass
class Tree:
    relationship_tree: Dict[int, Dict[int, List[int]]]
    members: Dict[int, Member]
    ancestor_id: Optional[int] = None
    encoded_tree: Optional[str] = None
    name: Optional[str] = None

    def get_blood_relatives(self) -> Set[int]:
        parents = self.relationship_tree.keys()
        children = chain.from_iterable(
            ch
            for _, partners in self.relationship_tree.items()
            for ch in partners.values()
        )
        return set(chain(parents, children))
