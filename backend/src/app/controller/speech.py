from typing import Annotated

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, StringConstraints, ValidationError

from app.controller.errors import ErrorResponse
from app.domain.errors import InvalidAudio, SpeechUnavailable
from app.usecase.speech import MAX_BASE64_LENGTH, MAX_SECONDS, SpeechTranscription

router = APIRouter(prefix="/speech", tags=["speech"])
MAX_REQUEST_BYTES = MAX_BASE64_LENGTH + 256


class SpeechStatus(BaseModel):
    available: bool
    max_seconds: int


class DictationRequest(BaseModel):
    audio: Annotated[str, StringConstraints(min_length=1, max_length=MAX_BASE64_LENGTH)]


class DictationResponse(BaseModel):
    text: str


@router.get("")
async def status(request: Request) -> SpeechStatus:
    return SpeechStatus(
        available=request.app.state.providers.speech is not None, max_seconds=MAX_SECONDS
    )


@router.post(
    "/transcriptions",
    responses={422: {"model": ErrorResponse}, 503: {"model": ErrorResponse}},
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {"application/json": {"schema": DictationRequest.model_json_schema()}},
        }
    },
)
async def transcribe(request: Request, response: Response) -> DictationResponse:
    speech: SpeechTranscription | None = request.app.state.providers.speech
    if speech is None:
        raise SpeechUnavailable()
    if request.headers.get("Content-Type", "").partition(";")[0].strip() != "application/json":
        raise InvalidAudio()
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_REQUEST_BYTES:
            raise InvalidAudio()
        data.extend(chunk)
    try:
        recording = DictationRequest.model_validate_json(data)
    except ValidationError:
        raise InvalidAudio() from None
    response.headers["Cache-Control"] = "no-store"
    return DictationResponse(text=await speech.transcribe(recording.audio))
