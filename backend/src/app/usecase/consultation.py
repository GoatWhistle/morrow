import hashlib
import json
from dataclasses import asdict
from time import monotonic
from uuid import uuid4

from app.domain.errors import DialogueMissing, ModelFailure
from app.usecase.consultation_agent import AgentTurn, TurnEvidence
from app.usecase.consultation_types import Catalog, Dialogue, Dialogues, Locale, Result
from app.usecase.interface import LanguageModel, Logger


class Consultation:
    def __init__(
        self,
        catalog: Catalog,
        dialogues: Dialogues,
        model: LanguageModel | None,
        logger: Logger,
        timeout_s: float = 15,
    ) -> None:
        self._dialogues = dialogues
        self._agent = AgentTurn(catalog, model, timeout_s) if model else None
        self._logger = logger

    async def turn(
        self,
        message: str,
        locale: Locale,
        turn_id: str,
        session_id: str | None,
    ) -> dict[str, object]:
        fingerprint = hashlib.sha256(
            json.dumps(
                [session_id, locale, message],
                ensure_ascii=False,
            ).encode()
        ).hexdigest()
        replay = await self._dialogues.replay(turn_id, fingerprint)
        if replay is not None:
            return replay
        existing = await self._dialogues.get(session_id) if session_id else None
        if session_id and existing is None:
            raise DialogueMissing()
        revision, dialogue = existing or (0, Dialogue())
        session = session_id or str(uuid4())
        started = monotonic()
        result, evidence = await self._result(dialogue, message, locale)
        answer = {
            "role": "assistant",
            "text": result.message or " ".join(c.text for c in result.claims),
        }
        if result.offer is not None:
            answer["offer_id"] = str(result.offer["offer_id"])
        dialogue.history = [
            *dialogue.history,
            {"role": "user", "text": message},
            answer,
        ][-4:]
        response = {"session_id": session, "turn_id": turn_id, **asdict(result)}
        saved = await self._dialogues.save(
            session, revision, dialogue, turn_id, fingerprint, response
        )
        self._logger.info(
            "consultation_turn",
            kind=result.kind,
            latency_ms=int((monotonic() - started) * 1000),
            model_calls=len(evidence.usages),
            input_tokens=sum(usage.input_tokens or 0 for usage in evidence.usages),
            output_tokens=sum(usage.output_tokens or 0 for usage in evidence.usages),
        )
        return saved

    async def _result(
        self,
        dialogue: Dialogue,
        message: str,
        locale: Locale,
    ) -> tuple[Result, TurnEvidence]:
        if self._agent is None:
            raise ModelFailure()
        evidence = TurnEvidence()
        try:
            result = await self._agent.run(dialogue, message, locale, evidence)
        except (TimeoutError, TypeError, ValueError) as exc:
            self._logger.warning("consultation_model_error", reason=type(exc).__name__)
            raise ModelFailure() from exc
        return result, evidence
