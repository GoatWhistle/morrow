from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, StringConstraints

from app.controller.catalog.offer import OfferResponse
from app.controller.customer_accounts import current_customer
from app.controller.errors import ErrorResponse
from app.domain.errors import ConsultationUnavailable
from app.usecase.consultation import Consultation
from app.usecase.consultation_types import Kind, Locale
from app.usecase.manager_handoff import HandoffReason


class TurnRequest(BaseModel):
    session_id: UUID | None = None
    turn_id: UUID
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    locale: Locale = "ru"


class SourceResponse(BaseModel):
    title: str
    url: str


class ClaimResponse(BaseModel):
    text: str
    sources: list[SourceResponse]


class QuestionResponse(BaseModel):
    field: str
    options: list[str]


class TurnResponse(BaseModel):
    session_id: UUID
    turn_id: UUID
    kind: Kind
    message: str
    claims: list[ClaimResponse]
    offer: OfferResponse | None
    question: QuestionResponse | None = None
    handoff_reason: HandoffReason | None = None


router = APIRouter(tags=["consultation"])


@router.post(
    "/consultations/turns",
    responses={status: {"model": ErrorResponse} for status in (404, 409, 422, 503)},
)
async def create_turn(data: TurnRequest, request: Request, response: Response) -> TurnResponse:
    response.headers["Cache-Control"] = "no-store"
    consultation: Consultation | None = request.app.state.providers.consultation
    if consultation is None:
        raise ConsultationUnavailable()
    result = await consultation.turn(
        data.message,
        data.locale,
        str(data.turn_id),
        str(data.session_id) if data.session_id else None,
        customer=await current_customer(request),
    )
    return TurnResponse.model_validate(result)
