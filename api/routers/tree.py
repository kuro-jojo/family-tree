from fastapi import APIRouter
from http import HTTPStatus
from typing import Dict, List

from fastapi import HTTPException
import psycopg
from pydantic import BaseModel
from api.constants import CONNECTION_STRING
from api.exceptions import MemberNotFoundException
from api.models.member import Member
from api.models.tree import Tree
from api.services.tree import TreeService


router = APIRouter(prefix="/tree")


class TreeRequest(BaseModel):
    relationship_tree: Dict[int, Dict[int, List[int]]]
    members: Dict[int, Member]
    ancestor: int


@router.get("/decode/{tree_id}")
def decode_tree(tree_id:int):
    try:
        with psycopg.connect(CONNECTION_STRING) as conn:
            with conn.cursor() as cursor:
                tree_service = TreeService(
                    conn,
                    cursor,
                )
                tree = tree_service.retrieve_tree(tree_id)

                return tree
    except MemberNotFoundException as e:
        raise HTTPException(status_code=400, detail=e.message)

@router.post("/", status_code=HTTPStatus.CREATED)
def new_tree(treeRequest: TreeRequest):
    if not treeRequest.members or not treeRequest.relationship_tree:
        raise HTTPException(
            status_code=400,
            detail="Relationship tree and members details must be provided!",
        )

    if not treeRequest.members.get(treeRequest.ancestor):
        raise HTTPException(
            status_code=400,
            detail=f"No detail provided for the member with id #{treeRequest.ancestor}.",
        )

    try:
        with psycopg.connect(CONNECTION_STRING) as conn:
            with conn.cursor() as cursor:
                tree_service = TreeService(
                    conn,
                    cursor
                )
                return {
                    "message": "Tree created successfully!",
                    "encoded_tree": tree_service.create_tree(
                    Tree(
                    treeRequest.relationship_tree,
                    treeRequest.members,
                    treeRequest.ancestor))
                }
    except MemberNotFoundException as e:
        raise HTTPException(status_code=400, detail=e.message)