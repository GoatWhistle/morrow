from collections.abc import Mapping
from dataclasses import dataclass
from enum import StrEnum

from app.adapter.decision.system_one import TYPESAFE_URL

OPENAI_RESPONSES_URL = "https://api.openai.com/v1"
DEEPSEEK_URL = "https://api.deepseek.com"
DEEPSEEK_MODEL = "deepseek-flash"


class DecisionProvider(StrEnum):
    LEXICAL = "lexical"
    SYSTEM_ONE = "system_one"


class LanguageProvider(StrEnum):
    NONE = "none"
    CLAUDE = "claude"
    DEEPSEEK = "deepseek"
    RESPONSES = "responses"


class ConfigError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class Settings:
    decision_provider: DecisionProvider = DecisionProvider.LEXICAL
    decision_url: str = TYPESAFE_URL
    decision_api_key: str | None = None
    decision_timeout_s: float = 10.0
    language_provider: LanguageProvider = LanguageProvider.DEEPSEEK
    database_url: str | None = None
    deepseek_base_url: str = DEEPSEEK_URL
    deepseek_model: str = DEEPSEEK_MODEL
    deepseek_api_key: str | None = None
    responses_base_url: str = OPENAI_RESPONSES_URL
    responses_api_key: str | None = None
    responses_model: str | None = None
    manager_access_key: str | None = None
    manager_demo_access: bool = False
    gigaam_model_dir: str | None = None


def load_settings(env: Mapping[str, str]) -> Settings:
    return Settings(
        decision_provider=_choice(
            env, "DECISION_MODEL", DecisionProvider, DecisionProvider.LEXICAL
        ),
        decision_url=env.get("DECISION_MODEL_URL") or TYPESAFE_URL,
        decision_api_key=env.get("DECISION_MODEL_API_KEY") or None,
        decision_timeout_s=_positive(env, "DECISION_MODEL_TIMEOUT_S", 10.0),
        language_provider=_choice(
            env, "LANGUAGE_MODEL", LanguageProvider, LanguageProvider.DEEPSEEK
        ),
        database_url=env.get("DATABASE_URL") or None,
        deepseek_base_url=env.get("DEEPSEEK_BASE_URL") or DEEPSEEK_URL,
        deepseek_model=env.get("DEEPSEEK_MODEL") or DEEPSEEK_MODEL,
        deepseek_api_key=env.get("DEEPSEEK_API_KEY") or None,
        responses_base_url=env.get("RESPONSES_BASE_URL") or OPENAI_RESPONSES_URL,
        responses_api_key=env.get("RESPONSES_API_KEY") or None,
        responses_model=env.get("RESPONSES_MODEL") or None,
        manager_access_key=env.get("MANAGER_ACCESS_KEY") or None,
        manager_demo_access=env.get("MANAGER_DEMO_ACCESS") == "true",
        gigaam_model_dir=env.get("GIGAAM_MODEL_DIR") or None,
    )


def _choice[E: StrEnum](env: Mapping[str, str], name: str, kind: type[E], default: E) -> E:
    raw = env.get(name) or default.value
    try:
        return kind(raw)
    except ValueError:
        allowed = ", ".join(member.value for member in kind)
        raise ConfigError(f"{name}={raw!r} is not supported; use one of: {allowed}") from None


def _positive(env: Mapping[str, str], name: str, default: float) -> float:
    raw = env.get(name)
    if not raw:
        return default
    try:
        value = float(raw)
    except ValueError:
        raise ConfigError(f"{name}={raw!r} is not a number") from None
    if value <= 0:
        raise ConfigError(f"{name}={raw!r} must be positive")
    return value
