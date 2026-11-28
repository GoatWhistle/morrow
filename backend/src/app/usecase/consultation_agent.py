import asyncio
import json

from app.domain.inference import StructuredRequest
from app.usecase.agent_actions import (
    HANDOFF_INSTRUCTIONS,
    NEXT_ACTION_SCHEMA,
    SCHEMA,
    SYSTEM,
    InvalidAgentAction,
    apply_update,
    handoff_schemas,
)
from app.usecase.consultation_actions import TurnActions, TurnEvidence
from app.usecase.consultation_types import Catalog, Dialogue, Locale, Result
from app.usecase.interface import LanguageModel


class AgentTurn:
    def __init__(
        self,
        catalog: Catalog,
        model: LanguageModel,
        timeout_s: float = 15,
        *,
        handoff: bool = False,
    ) -> None:
        self._catalog = catalog
        self._model = model
        self._timeout_s = timeout_s
        self._handoff = handoff
        self._system = SYSTEM + HANDOFF_INSTRUCTIONS if handoff else SYSTEM
        self._first_schema, self._next_schema = (
            handoff_schemas() if handoff else (SCHEMA, NEXT_ACTION_SCHEMA)
        )

    async def run(
        self, dialogue: Dialogue, message: str, locale: Locale, evidence: TurnEvidence
    ) -> Result:
        actions = TurnActions(self._catalog, dialogue, locale, evidence, handoff=self._handoff)
        calls: set[str] = set()
        updated = False
        repaired = False
        feedback: str | None = None
        async with asyncio.timeout(self._timeout_s):
            for step in range(5):
                completion = await self._model.complete(
                    StructuredRequest(
                        self._system,
                        evidence.prompt(dialogue, message, locale, feedback),
                        self._next_schema if updated else self._first_schema,
                    )
                )
                evidence.usages.append(completion.usage)
                evidence.requests += 1
                try:
                    action = completion.output.get("action")
                    if not isinstance(action, dict):
                        raise InvalidAgentAction("Invalid action")
                    if not updated:
                        apply_update(
                            dialogue,
                            completion.output.get("new_task"),
                            completion.output.get("question_resolved"),
                            completion.output.get("requirement_updates"),
                        )
                        updated = True
                    elif (
                        completion.output.get("new_task", False) is not False
                        or completion.output.get("question_resolved", False) is not False
                        or completion.output.get("requirement_updates", []) != []
                    ):
                        raise InvalidAgentAction("Dialogue update after first action")
                    if action.get("type") != "tool":
                        return await actions.finish(action)
                    if step >= 3 + int(repaired):
                        break
                    call = json.dumps(action, sort_keys=True)
                    if call not in calls:
                        result = await actions.call(action)
                        calls.add(call)
                        evidence.context.append({"tool": action["name"], "result": result})
                except InvalidAgentAction as exc:
                    if repaired or not self._handoff:
                        raise
                    repaired = True
                    feedback = str(exc)
                else:
                    feedback = None
        raise InvalidAgentAction("Tool budget exhausted")
