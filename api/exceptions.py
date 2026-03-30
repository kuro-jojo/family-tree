class MemberIsAncestorAndDescendantException(Exception):
    def __init__(self, member_id: int) -> None:
        super().__init__()
        self.member_id = member_id
        self.message = f"The tree is malformed. Member #{self.member_id} is both ancestor and descendant in the tree."

    def __str__(self) -> str:
        return self.message


class BadRequestException(Exception):
    def __init__(self, message: str) -> None:
        super().__init__()
        self.message = message

    def __str__(self) -> str:
        return self.message


class MalformedTreeException(Exception):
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
