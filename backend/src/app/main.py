from __future__ import annotations

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import TYPE_CHECKING, cast

from fastapi import FastAPI

from app.adapter.decision.lexical import LexicalDecisionModel
from app.adapter.decision.system_one import SystemOneModel
from app.adapter.llm.responses import ResponsesModel
from app.adapter.log.stdlib import StdlibLogger
from app.controller.errors import ErrorHandlers
from app.controller.router import api_router_v1
from app.settings import (
    OPENAI_RESPONSES_URL,
    ConfigError,
    DecisionProvider,
    LanguageProvider,
    Settings,
    load_settings,
)
from app.usecase.consultation import Consultation
from app.usecase.interface import DecisionModel, LanguageModel, Logger
from app.usecase.storefront import Storefront

if TYPE_CHECKING:
    from psycopg import AsyncConnection
    from psycopg.rows import DictRow
    from psycopg_pool import AsyncConnectionPool


@dataclass(frozen=True, slots=True)
class Providers:
    decision: DecisionModel
    language: LanguageModel | None
    logger: Logger
    consultation: Consultation | None = None
    storefront: Storefront | None = None

    async def aclose(self) -> None:
        await self.decision.aclose()


def build_decision_model(settings: Settings) -> DecisionModel:
    match settings.decision_provider:
        case DecisionProvider.LEXICAL:
            return LexicalDecisionModel()
        case DecisionProvider.SYSTEM_ONE:
            return SystemOneModel(
                base_url=settings.decision_url,
                api_key=settings.decision_api_key,
                timeout_s=settings.decision_timeout_s,
            )


def build_language_model(settings: Settings) -> LanguageModel | None:
    match settings.language_provider:
        case LanguageProvider.NONE:
            return None
        case LanguageProvider.RESPONSES:
            if settings.responses_model and (
                settings.responses_api_key
                or settings.responses_base_url.rstrip("/") != OPENAI_RESPONSES_URL
            ):
                return ResponsesModel(
                    settings.responses_base_url,
                    settings.responses_api_key,
                    settings.responses_model,
                )
            return None
        case LanguageProvider.CLAUDE:
            try:
                from app.adapter.llm.claude_agent import ClaudeAgentModel
            except ModuleNotFoundError as exc:
                raise _missing_llm_group(settings, exc) from exc
            return ClaudeAgentModel()
        case LanguageProvider.CODEX:
            try:
                from app.adapter.llm.codex_agent import CodexAgentModel
            except ModuleNotFoundError as exc:
                raise _missing_llm_group(settings, exc) from exc
            return CodexAgentModel()


def _missing_llm_group(settings: Settings, exc: ModuleNotFoundError) -> ConfigError:
    return ConfigError(
        f"LANGUAGE_MODEL={settings.language_provider.value} needs package {exc.name!r}; "
        "install the llm dependency group (uv sync --group llm) or build the image with LLM=true"
    )


async def build_catalog_services(
    database_url: str,
    model: LanguageModel | None,
    logger: Logger,
    timeout_s: float,
) -> tuple[Consultation, Storefront, AsyncConnectionPool[AsyncConnection[DictRow]]]:
    from psycopg.rows import dict_row
    from psycopg_pool import AsyncConnectionPool

    from app.repository.postgres.catalog import PostgresCatalog
    from app.repository.postgres.dialogues import PostgresDialogues

    pool = cast(
        "AsyncConnectionPool[AsyncConnection[DictRow]]",
        AsyncConnectionPool(database_url, kwargs={"row_factory": dict_row}, open=False),
    )
    await pool.open()
    catalog = PostgresCatalog(pool)
    consultation = Consultation(catalog, PostgresDialogues(pool), model, logger, timeout_s)
    return consultation, Storefront(catalog), pool


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or load_settings(os.environ)
    language = build_language_model(config)
    logger = StdlibLogger("app")

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        decision = build_decision_model(config)
        pool = None
        try:
            consultation = None
            storefront = None
            if config.database_url:
                consultation, storefront, pool = await build_catalog_services(
                    config.database_url,
                    language,
                    logger,
                    90 if config.language_provider == LanguageProvider.CODEX else 15,
                )
            app.state.providers = Providers(decision, language, logger, consultation, storefront)
            yield
        finally:
            await decision.aclose()
            if isinstance(language, ResponsesModel):
                await language.aclose()
            if pool is not None:
                await pool.close()

    app = FastAPI(title="app", lifespan=lifespan)
    ErrorHandlers(logger).register(app)
    app.include_router(api_router_v1)
    return app
