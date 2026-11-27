from dataclasses import asdict, dataclass, field
from typing import Literal, Protocol

from app.usecase.manager_handoff import HandoffReason

type Requirements = dict[str, str | int]
type Locale = Literal["ru", "en"]
type Kind = Literal["clarify", "recommend", "answer", "no_match", "handoff"]


@dataclass(slots=True)
class Dialogue:
    requirements: Requirements = field(default_factory=dict)
    category: str | None = None
    pending_field: str | None = None
    selected_offer_id: str | None = None
    candidate_offer_ids: list[str] = field(default_factory=list)
    history: list[dict[str, str]] = field(default_factory=list)
    pending_options: list[str] = field(default_factory=list)
    handoff_reason: HandoffReason | None = None
    customer_login_id: str | None = None
    customer_purchases: list[dict[str, object]] | None = None

    def clear_question(self) -> None:
        self.pending_field = None
        self.pending_options = []

    def snapshot(self) -> dict[str, object]:
        return asdict(self)

    def prompt_context(self) -> dict[str, object]:
        context = self.snapshot()
        del context["customer_login_id"]
        del context["customer_purchases"]
        return context


@dataclass(frozen=True, slots=True)
class Claim:
    text: str
    sources: list[dict[str, str]]


@dataclass(frozen=True, slots=True)
class Question:
    field: str
    options: list[str]


@dataclass(frozen=True, slots=True)
class Result:
    kind: Kind
    message: str
    claims: list[Claim] = field(default_factory=list)
    offer: dict[str, object] | None = None
    question: Question | None = None
    handoff_reason: HandoffReason | None = None


class Catalog(Protocol):
    async def search(
        self, query: str, requirements: Requirements, category: str | None = None
    ) -> dict[str, object]: ...

    async def get_offer(self, offer_id: str) -> dict[str, object] | None: ...

    async def search_knowledge(
        self, query: str, family_key: str, edition: str | None = None
    ) -> list[dict[str, str]]: ...


class Dialogues(Protocol):
    async def get(self, session_id: str) -> tuple[int, Dialogue] | None: ...

    async def replay(self, turn_id: str, fingerprint: str) -> dict[str, object] | None: ...

    async def save(
        self,
        session_id: str,
        revision: int,
        dialogue: Dialogue,
        turn_id: str,
        fingerprint: str,
        response: dict[str, object],
    ) -> dict[str, object]: ...
