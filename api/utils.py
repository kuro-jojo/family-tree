from itertools import chain
from typing import Dict, List, Set


def flatten_dict(d: Dict[int, Dict[int, List[int]]]) -> Set[int]:
    return set(
        chain.from_iterable(
            chain([out_k, in_k], v)
            for out_k, inner_dict in d.items()
            for in_k, v in inner_dict.items()
        )
    )
