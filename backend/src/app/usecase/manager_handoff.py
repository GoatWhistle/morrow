from dataclasses import dataclass, replace
from datetime import datetime
from hmac import compare_digest
from typing import Literal, Protocol

from app.domain.errors import DialogueMissing, ManagerAccessDenied
from app.usecase.customer_accounts import CustomerAccounts, CustomerLogin

type HandoffReason = Literal["unclear_request", "insufficient_knowledge"]
type TicketStatus = Literal["waiting", "active", "closed"]
type MessageRole = Literal["customer", "manager"]

HANDOFF_REASONS: tuple[HandoffReason, ...] = ("unclear_request", "insufficient_knowledge")


@dataclass(frozen=True, slots=True)
class TicketSummary:
    session_id: str
    reason: HandoffReason
    status: TicketStatus
    request: str
    created_at: datetime


@dataclass(frozen=True, slots=True)
class ChatMessage:
    message_id: str
    role: MessageRole
    text: str
    created_at: datetime


@dataclass(frozen=True, slots=True)
class Ticket:
    summary: TicketSummary
    context: dict[str, object]
    messages: list[ChatMessage]


class HandoffStore(Protocol):
    async def queue(self) -> list[TicketSummary]: ...

    async def get(self, session_id: str) -> Ticket: ...

    async def move(self, session_id: str, old: TicketStatus, new: TicketStatus) -> Ticket: ...

    async def append(
        self, session_id: str, message_id: str, role: MessageRole, text: str
    ) -> Ticket: ...


class ManagerHandoff:
    def __init__(
        self,
        store: HandoffStore,
        access_key: str | None,
        customers: CustomerAccounts,
        *,
        demo_access: bool = False,
    ) -> None:
        self._store = store
        self._key = access_key
        self._customers = customers
        self.demo_access = demo_access

    def _authorize(self, key: str) -> None:
        if self.demo_access and key == "":
            return
        if not self._key or not compare_digest(self._key.encode(), key.encode()):
            raise ManagerAccessDenied()

    async def queue(self, key: str) -> list[TicketSummary]:
        self._authorize(key)
        return await self._store.queue()

    async def manager_ticket(self, key: str, session_id: str) -> Ticket:
        self._authorize(key)
        return await self._with_purchases(await self._store.get(session_id))

    async def _with_purchases(self, ticket: Ticket) -> Ticket:
        login_id = ticket.context.get("customer_login_id")
        if ticket.context.get("customer_purchases") is not None or not isinstance(login_id, str):
            return ticket
        purchases = await self._customers.purchase_summary_for_login(login_id)
        return replace(ticket, context={**ticket.context, "customer_purchases": purchases})

    async def customer_ticket(
        self, session_id: str, customer: CustomerLogin | None = None
    ) -> Ticket:
        ticket = await self._store.get(session_id)
        if ticket.context.get("customer_login_id") != (customer.id if customer else None):
            raise DialogueMissing()
        return ticket

    async def join(self, key: str, session_id: str) -> Ticket:
        self._authorize(key)
        return await self._with_purchases(await self._store.move(session_id, "waiting", "active"))

    async def close(self, key: str, session_id: str) -> Ticket:
        self._authorize(key)
        return await self._with_purchases(await self._store.move(session_id, "active", "closed"))

    async def reply(self, key: str, session_id: str, message_id: str, text: str) -> Ticket:
        self._authorize(key)
        return await self._with_purchases(
            await self._store.append(session_id, message_id, "manager", text)
        )

    async def send(
        self, session_id: str, message_id: str, text: str, customer: CustomerLogin | None = None
    ) -> Ticket:
        await self.customer_ticket(session_id, customer)
        return await self._store.append(session_id, message_id, "customer", text)
