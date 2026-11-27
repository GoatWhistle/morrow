import asyncio
import json
from dataclasses import dataclass, field
from typing import Annotated

from pydantic_ai import Agent, NativeOutput, RunContext, StructuredDict, Tool
from pydantic_ai.exceptions import AgentRunError
from pydantic_ai.models import Model
from pydantic_ai.usage import UsageLimits

from app.domain.errors import ModelFailure
from app.domain.inference import Usage
from app.usecase.agent_actions import (
    HANDOFF_INSTRUCTIONS,
    SCHEMA,
    SYSTEM,
    UPDATE_FIELDS,
    apply_update,
    handoff_schemas,
    object_schema,
)
from app.usecase.consultation_actions import Action, TurnActions, TurnEvidence
from app.usecase.consultation_types import Catalog, Dialogue, Locale, Result

UPDATE_SCHEMA = object_schema(UPDATE_FIELDS)
DialogueUpdate = Annotated[dict[str, object], StructuredDict(UPDATE_SCHEMA)]
UPDATE_INSTRUCTIONS = (
    " Put the dialogue updates in the update object of your first "
    "tool call or final output, even when there are no changes. For every subsequent action "
    "set update to null. Call one catalog tool at a time."
)


@dataclass
class TurnContext:
    dialogue: Dialogue
    actions: TurnActions
    updated: bool = False
    tool_results: dict[str, object] = field(default_factory=dict)

    def update(self, data: object) -> None:
        if self.updated:
            if data is not None:
                raise ValueError("Dialogue update after first action")
            return
        if not isinstance(data, dict):
            raise TypeError("First action requires a dialogue update")
        apply_update(
            self.dialogue,
            data.get("new_task"),
            data.get("question_resolved"),
            data.get("requirement_updates"),
        )
        self.updated = True

    async def call(self, name: str, update: DialogueUpdate | None, **arguments: object) -> object:
        self.update(update)
        action = {"name": name, **arguments}
        key = json.dumps(action, sort_keys=True)
        if key not in self.tool_results:
            self.tool_results[key] = await self.actions.call(action)
        return self.tool_results[key]


async def search_catalog(
    ctx: RunContext[TurnContext],
    update: DialogueUpdate | None,
    query: str | None,
    category: str | None,
) -> object:
    return await ctx.deps.call("search_catalog", update, query=query, category=category)


async def get_offer(
    ctx: RunContext[TurnContext], update: DialogueUpdate | None, offer_id: str
) -> object:
    return await ctx.deps.call("get_offer", update, offer_id=offer_id)


async def search_knowledge(
    ctx: RunContext[TurnContext],
    update: DialogueUpdate | None,
    query: str,
    family_key: str,
    edition: str | None,
) -> object:
    return await ctx.deps.call(
        "search_knowledge", update, query=query, family_key=family_key, edition=edition
    )


class PydanticConsultationAgent:
    def __init__(self, catalog: Catalog, model: Model, *, handoff: bool = False) -> None:
        self._catalog = catalog
        self._model_name = model.model_name
        self._handoff = handoff
        schema = handoff_schemas()[0] if handoff else SCHEMA
        final_actions = [
            action
            for action in schema["properties"]["action"]["anyOf"]
            if action["properties"]["type"]["const"] != "tool"
        ]
        output = StructuredDict(
            object_schema(
                {
                    "update": {"anyOf": [UPDATE_SCHEMA, {"type": "null"}]},
                    "action": {"anyOf": final_actions},
                }
            )
        )
        self._agent: Agent[TurnContext, Action] = Agent(
            model,
            deps_type=TurnContext,
            instructions=SYSTEM + (HANDOFF_INSTRUCTIONS if handoff else "") + UPDATE_INSTRUCTIONS,
            output_type=NativeOutput(output, name="consultation_result", strict=True),
            tools=[
                Tool(
                    search_catalog,
                    description="Find catalog families and variants.",
                    sequential=True,
                ),
                Tool(get_offer, description="Read one SKU and its catalog facts.", sequential=True),
                Tool(
                    search_knowledge,
                    description="Find product reference excerpts.",
                    sequential=True,
                ),
            ],
            retries=0,
            end_strategy="early",
        )

    async def run(
        self, dialogue: Dialogue, message: str, locale: Locale, evidence: TurnEvidence
    ) -> Result:
        actions = TurnActions(self._catalog, dialogue, locale, evidence, handoff=self._handoff)
        context = TurnContext(dialogue, actions)
        prompt = evidence.prompt(dialogue, message, locale)
        async with asyncio.timeout(15):
            try:
                run = await self._agent.run(
                    prompt,
                    deps=context,
                    usage_limits=UsageLimits(request_limit=4, tool_calls_limit=3),
                )
            except AgentRunError as exc:
                raise ModelFailure() from exc
            context.update(run.output.get("update"))
            action = run.output.get("action")
            if not isinstance(action, dict):
                raise TypeError("Invalid final action")
            result = await actions.finish(action)
        evidence.requests = run.usage.requests
        evidence.usages.append(
            Usage(
                self._model_name,
                input_tokens=run.usage.input_tokens,
                output_tokens=run.usage.output_tokens,
            )
        )
        return result
