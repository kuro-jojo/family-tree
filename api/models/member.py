import json

from typing import Any, Dict, List

from pydantic import BaseModel


class Member(BaseModel):
    id: int
    first_name: str
    last_name: str | None
    gender: str
    # image: str
    father: int | None
    mother: int | None
    partners: Dict[
        int, List[int]
    ]  # for each partners we'll have the children associated
    isBloodRelative: bool = True
    isAncestor: bool

    def to_sql_tuple(self):
        return (
            self.first_name,
            self.last_name,
            self.gender,
            self.father,
            self.mother,
            json.dumps(self.partners),
            self.isBloodRelative,
            self.isAncestor,
        )

    def to_sql_tuple_for_new_member(self):
        return (
            self.first_name,
            self.last_name,
            self.gender,
            self.isBloodRelative,
            self.isAncestor,
        )

    @classmethod
    def from_tuple(cls, member: tuple[Any, ...]) -> Member:
        return Member(
            id=member[0],
            first_name=member[1],
            last_name=member[2],
            gender=member[3],
            father=member[4],
            mother=member[5],
            partners=member[6],
            isBloodRelative=member[7],
            isAncestor=member[8],
        )
