from datetime import date, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Request, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, StringConstraints

from app.controller.customer_accounts import current_customer
from app.controller.errors import ErrorResponse
from app.domain.errors import ConsultationUnavailable, ManagerAccessDenied
from app.usecase.customer_accounts import CustomerLogin
from app.usecase.manager_handoff import (
    HandoffReason,
    ManagerHandoff,
    MessageRole,
    Ticket,
    TicketStatus,
    TicketSummary,
)


class ChatMessageResponse(BaseModel):
    message_id: UUID
    role: MessageRole
    text: str
    created_at: datetime


class ChatMessageRequest(BaseModel):
    message_id: UUID
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class TicketSummaryResponse(BaseModel):
    session_id: UUID
    reason: HandoffReason
    status: TicketStatus
    request: str
    created_at: datetime


class ContextMessageResponse(BaseModel):
    role: str
    text: str
    offer_id: str | None = None


class PurchaseContextResponse(BaseModel):
    offer_id: str
    product: str
    edition: str | None
    quantity: int
    quantity_unit: str | None
    expires_on: date


class TicketContextResponse(BaseModel):
    history: list[ContextMessageResponse]
    requirements: dict[str, str | int]
    selected_offer_id: str | None = None
    signed_in: bool
    customer_purchases: list[PurchaseContextResponse] | None = None


class ManagerTicketResponse(BaseModel):
    summary: TicketSummaryResponse
    context: TicketContextResponse
    messages: list[ChatMessageResponse]


class ManagerAccessMode(BaseModel):
    demo: bool


class CustomerHandoffResponse(BaseModel):
    status: TicketStatus
    messages: list[ChatMessageResponse]


def handoff_service(request: Request, response: Response) -> ManagerHandoff:
    response.headers["Cache-Control"] = "no-store"
    service: ManagerHandoff | None = request.app.state.providers.handoffs
    if service is None:
        raise ConsultationUnavailable()
    return service


def manager_key(
    request: Request,
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(HTTPBearer(auto_error=False))
    ],
) -> str:
    if credentials is None and request.headers.get("Sec-Fetch-Site") == "cross-site":
        raise ManagerAccessDenied()
    return credentials.credentials if credentials else ""


def manager_view(ticket: Ticket) -> ManagerTicketResponse:
    return ManagerTicketResponse.model_validate(
        {
            "summary": ticket.summary,
            "context": {
                **ticket.context,
                "signed_in": ticket.context.get("customer_login_id") is not None,
            },
            "messages": ticket.messages,
        },
        from_attributes=True,
    )


def customer_view(ticket: Ticket) -> CustomerHandoffResponse:
    return CustomerHandoffResponse.model_validate(
        {"status": ticket.summary.status, "messages": ticket.messages}, from_attributes=True
    )


type Handoffs = Annotated[ManagerHandoff, Depends(handoff_service)]
type ManagerKey = Annotated[str, Depends(manager_key)]
type CustomerSession = Annotated[UUID, Header(alias="X-Consultation-Session")]
type SignedInCustomer = Annotated[CustomerLogin | None, Depends(current_customer)]

manager_router = APIRouter(
    prefix="/manager/tickets",
    tags=["manager"],
    responses={status: {"model": ErrorResponse} for status in (401, 404, 409, 422, 503)},
)
customer_router = APIRouter(
    prefix="/consultations/handoff",
    tags=["consultation"],
    responses={status: {"model": ErrorResponse} for status in (404, 409, 422, 503)},
)


@manager_router.get("/access")
async def manager_access(request: Request, response: Response) -> ManagerAccessMode:
    response.headers["Cache-Control"] = "no-store"
    handoffs: ManagerHandoff | None = request.app.state.providers.handoffs
    return ManagerAccessMode(demo=bool(handoffs and handoffs.demo_access))


@manager_router.get("")
async def list_manager_tickets(handoffs: Handoffs, key: ManagerKey) -> list[TicketSummaryResponse]:
    tickets: list[TicketSummary] = await handoffs.queue(key)
    return [TicketSummaryResponse.model_validate(item, from_attributes=True) for item in tickets]


@manager_router.get("/{session_id}")
async def get_manager_ticket(
    session_id: UUID, handoffs: Handoffs, key: ManagerKey
) -> ManagerTicketResponse:
    return manager_view(await handoffs.manager_ticket(key, str(session_id)))


@manager_router.post("/{session_id}/join")
async def join_manager_ticket(
    session_id: UUID, handoffs: Handoffs, key: ManagerKey
) -> ManagerTicketResponse:
    return manager_view(await handoffs.join(key, str(session_id)))


@manager_router.post("/{session_id}/close")
async def close_manager_ticket(
    session_id: UUID, handoffs: Handoffs, key: ManagerKey
) -> ManagerTicketResponse:
    return manager_view(await handoffs.close(key, str(session_id)))


@manager_router.post("/{session_id}/messages")
async def post_manager_message(
    session_id: UUID, data: ChatMessageRequest, handoffs: Handoffs, key: ManagerKey
) -> ManagerTicketResponse:
    return manager_view(await handoffs.reply(key, str(session_id), str(data.message_id), data.text))


@customer_router.get("")
async def get_customer_handoff(
    session: CustomerSession, handoffs: Handoffs, customer: SignedInCustomer
) -> CustomerHandoffResponse:
    return customer_view(await handoffs.customer_ticket(str(session), customer))


@customer_router.post("/messages")
async def post_customer_message(
    data: ChatMessageRequest,
    session: CustomerSession,
    handoffs: Handoffs,
    customer: SignedInCustomer,
) -> CustomerHandoffResponse:
    return customer_view(
        await handoffs.send(str(session), str(data.message_id), data.text, customer)
    )
