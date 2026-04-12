class MemberIsAncestorAndDescendantException(Exception):
    def __init__(self, member_id: int, original_id: int | str | None = None, member_name: str | None = None) -> None:
        super().__init__()
        self.member_id = member_id
        self.member_name = member_name
        
        info = f"#{original_id}" if original_id else f"ID {member_id}"
        if member_name:
            info = f"{member_name} ({info})"
            
        self.message = f"The tree is malformed. Member {info} is both ancestor and descendant in the tree."

    def __str__(self) -> str:
        return self.message


class BadRequestException(Exception):
    def __init__(self, message: str) -> None:
        super().__init__()
        self.message = message

    def __str__(self) -> str:
        return self.message


class EntityNotFoundException(Exception):
    def __init__(self, message: str) -> None:
        super().__init__()
        self.message = message

    def __str__(self) -> str:
        return self.message
