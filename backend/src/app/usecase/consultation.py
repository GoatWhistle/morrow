import hashlib
import json
from dataclasses import asdict
from time import monotonic
from uuid import uuid4

from app.domain.errors import DialogueMissing, ManagedDialogue, ModelFailure
from app.usecase.agent_actions import InvalidAgentAction
from app.usecase.consultation_actions import ConsultationAgent, TurnEvidence
from app.usecase.consultation_types import Dialogue, Dialogues, Locale, Result
from app.usecase.customer_accounts import CustomerAccounts, CustomerLogin
from app.usecase.interface import Logger


class Consultation:
    def __init__(
        self,
        dialogues: Dialogues,
        agent: ConsultationAgent | None,
        logger: Logger,
        *,
        customers: CustomerAccounts | None = None,
        handoff: bool = False,
    ) -> None:
        self._dialogues = dialogues
        self._agent = agent
        self._logger = logger
        self._customers = customers
        self._handoff = handoff

    async def turn(
        self,
        message: str,
        locale: Locale,
        turn_id: str,
        session_id: str | None,
        *,
        customer: CustomerLogin | None = None,
    ) -> dict[str, object]:
        customer_login_id = customer.id if customer else None
        inputs = [session_id, locale, message]
        if customer_login_id is not None:
            inputs.append(customer_login_id)
        fingerprint = hashlib.sha256(json.dumps(inputs, ensure_ascii=False).encode()).hexdigest()
        replay = await self._dialogues.replay(turn_id, fingerprint)
        if replay is not None:
            return replay
        existing = await self._dialogues.get(session_id) if session_id else None
        if session_id and existing is None:
            raise DialogueMissing()
        revision, dialogue = existing or (0, Dialogue(customer_login_id=customer_login_id))
        if dialogue.customer_login_id != customer_login_id:
            raise DialogueMissing()
        if dialogue.handoff_reason:
            raise ManagedDialogue()
        session = session_id or str(uuid4())
        started = monotonic()
        result, evidence = await self._result(dialogue, message, locale, customer)
        if dialogue.handoff_reason:
            dialogue.customer_purchases = evidence.customer_purchases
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
            model_calls=evidence.requests,
            input_tokens=sum(usage.input_tokens or 0 for usage in evidence.usages),
            output_tokens=sum(usage.output_tokens or 0 for usage in evidence.usages),
        )
        return saved

    async def _result(
        self,
        dialogue: Dialogue,
        message: str,
        locale: Locale,
        customer: CustomerLogin | None,
    ) -> tuple[Result, TurnEvidence]:
        if self._agent is None:
            raise ModelFailure()
        evidence = TurnEvidence()
        if self._customers is not None and customer is not None:
            evidence.customer_purchases = await self._customers.purchase_summary(customer)
        try:
            result = await self._agent.run(dialogue, message, locale, evidence)
        except (ModelFailure, TimeoutError, TypeError, ValueError) as exc:
            self._logger.warning(
                "consultation_model_error",
                reason=type(exc).__name__,
                validation=str(exc) if isinstance(exc, InvalidAgentAction) else None,
            )
            if not self._handoff:
                raise ModelFailure() from exc
            dialogue.clear_question()
            dialogue.handoff_reason = "insufficient_knowledge"
            result = Result("handoff", "", handoff_reason=dialogue.handoff_reason)
        return result, evidence
