from fastapi import APIRouter
from http import HTTPStatus
from typing import Dict, List

from fastapi import HTTPException
import psycopg
from pydantic import BaseModel
from api.constants import CONNECTION_STRING
from api.exceptions import (
    BadRequestException,
    MemberIsAncestorAndDescendantException,
    EntityNotFoundException,
)
from api.models.member import Member
from api.models.tree import Tree
from api.services.tree import TreeService


router = APIRouter(prefix="/trees")


class TreeRequest(BaseModel):
    relationship_tree: Dict[int, Dict[int, List[int]]]
    members: Dict[int, Member]
    ancestor: int
    name: str | None = None


class TreeResponse(BaseModel):
    tree_id: int
    message: str


@router.get("/")
def list_trees() -> List[Dict]:
    with psycopg.connect(CONNECTION_STRING) as conn:
        with conn.cursor() as cursor:
            tree_service = TreeService(conn, cursor)
            return tree_service.list_trees()


@router.get("/{tree_id}")
def get_tree(tree_id: int) -> Tree:
    try:
        with psycopg.connect(CONNECTION_STRING) as conn:
            with conn.cursor() as cursor:
                tree_service = TreeService(
                    conn,
                    cursor,
                )
                return tree_service.retrieve_tree(tree_id)
    except EntityNotFoundException as e:
        raise HTTPException(status_code=HTTPStatus.NOT_FOUND, detail=e.message)


@router.put("/{tree_id}")
def update_tree(tree_id: int, treeRequest: TreeRequest):
    try:
        with psycopg.connect(CONNECTION_STRING) as conn:
            with conn.cursor() as cursor:
                tree_service = TreeService(conn, cursor)
                tree_service.update_tree(
                    tree_id,
                    Tree(
                        treeRequest.relationship_tree,
                        treeRequest.members,
                        treeRequest.ancestor,
                        name=treeRequest.name,
                    ),
                )
                return TreeResponse(
                    tree_id=tree_id, message="Tree updated successfully"
                )
    except (
        EntityNotFoundException,
        MemberIsAncestorAndDescendantException,
        BadRequestException,
    ) as e:
        raise HTTPException(status_code=HTTPStatus.BAD_REQUEST, detail=e.message)


@router.post("/", status_code=HTTPStatus.CREATED)
def new_tree(treeRequest: TreeRequest):
    if not treeRequest.members or not treeRequest.relationship_tree:
        raise HTTPException(
            status_code=HTTPStatus.BAD_REQUEST,
            detail="Relationship tree and members details must be provided!",
        )

    if not treeRequest.members.get(treeRequest.ancestor):
        raise HTTPException(
            status_code=HTTPStatus.BAD_REQUEST,
            detail=f"No detail provided for the member with id #{treeRequest.ancestor}.",
        )

    try:
        with psycopg.connect(CONNECTION_STRING) as conn:
            with conn.cursor() as cursor:
                tree_service = TreeService(conn, cursor)
                tree_id = tree_service.create_tree(
                    Tree(
                        treeRequest.relationship_tree,
                        treeRequest.members,
                        treeRequest.ancestor,
                        name=treeRequest.name,
                    )
                )
                return TreeResponse(
                    tree_id=tree_id, message="New tree created successfully"
                )
    except (
        EntityNotFoundException,
        MemberIsAncestorAndDescendantException,
        BadRequestException,
    ) as e:
        raise HTTPException(status_code=HTTPStatus.BAD_REQUEST, detail=e.message)
