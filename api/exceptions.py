
class MemberIsAncestorAndDescendantException(Exception):
    def __init__(self, member_id: int) -> None:
        super().__init__()
        self.member_id = member_id

    def __str__(self) -> str:
        return f"The tree is malformed. Member #{self.member_id} is both ancestor and descendant in the tree."


class MalformedTreeException(Exception):
    def __init__(self, message: str) -> None:
        super().__init__()
        self.message = message

    def __str__(self) -> str:
        return self.message

class MemberNotFoundException(Exception):
    def __init__(self, message: str) -> None:
        super().__init__()
        self.message = message

    def __str__(self) -> str:
        return self.message