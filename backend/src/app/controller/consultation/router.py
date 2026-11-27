from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Request
from pydantic import BaseModel, StringConstraints

from app.controller.errors import ErrorResponse
from app.domain.errors import ConsultationUnavailable
from app.usecase.consultation import Consultation
from app.usecase.consultation_types import Kind, Locale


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


class OfferResponse(BaseModel):
    offer_id: str
    name: str
    family: str
    edition: str | None
    quantity: int | None
    quantity_unit: str | None
    term_months: int | None
    purchase_type: str | None
    platform: str | None
    price_rub: str | None
    available: bool
    url: str
    snapshot_at: str
    vendor_code: str | None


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


router = APIRouter(tags=["consultation"])


@router.post(
    "/consultations/turns",
    responses={status: {"model": ErrorResponse} for status in (404, 409, 422, 503)},
)
async def create_turn(data: TurnRequest, request: Request) -> TurnResponse:
    consultation: Consultation | None = request.app.state.providers.consultation
    if consultation is None:
        raise ConsultationUnavailable()
    result = await consultation.turn(
        data.message,
        data.locale,
        str(data.turn_id),
        str(data.session_id) if data.session_id else None,
    )
    return TurnResponse.model_validate(result)
