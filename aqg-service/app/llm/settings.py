"""Which models the service uses, editable at run time by the Tutor's administrator.

The environment gives the starting values; once the administrator saves settings they are kept
in the database and win over the environment. API keys are never part of them: they stay in the
environment (OPENAI_API_KEY, ANTHROPIC_API_KEY, NVIDIA_NIM_API_KEY), and only whether each one is
set is ever shown.
"""
import ipaddress
import os
from typing import Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel
from sqlalchemy.orm import sessionmaker

from app.config import Settings
from app.llm import providers
from app.db import SettingRow
from app.schema import ModelConfig

# A provider by its LiteLLM name (see app.llm.providers for the ones that can be used)
Provider = str

MAX_FALLBACKS = 5
MAX_TEACHER_MODELS = 20

# Ollama's "think": the model's own default, off, or on with an effort (levels only change models
# that have them, such as gpt-oss; the others just think or not)
OllamaThinking = Literal["default", "off", "low", "medium", "high"]
SETTING_KEY = "llm"


def _is_metadata_address(host: str) -> bool:
    """The address of a cloud instance's metadata service or another link-local/unspecified one: the
    administrator can point the service at a server, and these would hand out the machine's credentials."""
    if host in ("metadata.google.internal", "metadata"):
        return True
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return False
    return address.is_link_local or address.is_unspecified or address.is_multicast


class CamelModel(BaseModel):
    """Read and written in camelCase, like the rest of the Tutor's JSON."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ModelChoice(CamelModel):
    provider: Provider
    model: str = Field(min_length=1, max_length=200)

    @field_validator("provider")
    @classmethod
    def known_provider(cls, provider: str) -> str:
        if not providers.is_supported(provider):
            raise ValueError(f"{provider!r} is not a provider that can be used")
        return provider

    @field_validator("model")
    @classmethod
    def strip(cls, model: str) -> str:
        model = model.strip()
        if not model:
            raise ValueError("the model needs a name")
        return model


class LlmSettings(CamelModel):
    primary: ModelChoice
    # Tried in order when a call to the model before fails (outage, overload, timeout, model withdrawn)
    fallbacks: list[ModelChoice] = Field(default_factory=list, max_length=MAX_FALLBACKS)
    # The models any teacher may pick for their own requests (the ones known to work for this use
    # case), on top of the one above; with their own key a teacher may pick others of its provider
    teacher_models: list[ModelChoice] = Field(default_factory=list, max_length=MAX_TEACHER_MODELS)
    ollama_base_url: str = Field(max_length=500)
    # Tokens the Ollama model reads at once (its num_ctx); None keeps the server's default, which
    # can be smaller than a prompt with several pieces of material
    ollama_context_length: int | None = Field(default=None, ge=1024, le=262144)
    ollama_thinking: OllamaThinking = "default"
    # Seconds before a call is abandoned
    timeout: float = Field(ge=5, le=900)
    # Keep the chain of thought of reasoning models on NIM (much slower)
    thinking: bool = False
    # Rewrites of a draft that failed the checks before it goes to the teacher as it is
    max_retries: int = Field(ge=0, le=5)
    # Off keeps what students write in discussions from ever leaving for the model provider
    discussion_suggestions: bool = True
    # Characters of course material per prompt
    context_chars: int = Field(ge=2000, le=60000)

    @field_validator("ollama_base_url")
    @classmethod
    def http_url(cls, url: str) -> str:
        url = url.strip().rstrip("/")
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("the Ollama address must be an http(s) URL, e.g. http://ollama:11434")
        if parsed.username or parsed.password:
            raise ValueError("the Ollama address cannot contain a user name or password")
        if _is_metadata_address(parsed.hostname or ""):
            raise ValueError("that address is not allowed (link-local and cloud metadata addresses)")
        return url

    @staticmethod
    def from_env(settings: Settings) -> "LlmSettings":
        # The bounds above are for what the administrator types; the environment is trusted as it is
        return LlmSettings.model_construct(
            primary=ModelChoice(provider=settings.provider, model=settings.model),
            fallbacks=[],
            ollama_base_url=settings.ollama_base_url,
            timeout=settings.llm_timeout,
            thinking=settings.llm_thinking,
            max_retries=settings.max_retries,
            discussion_suggestions=settings.discussion_suggestions,
            context_chars=settings.context_chars,
        )

    def choices(self) -> list[ModelChoice]:
        return [self.primary, *self.fallbacks]

    def chain_for(self, chosen: "ModelChoice | None") -> list[ModelChoice]:
        """The models in order of use. A teacher who picked a model gets that model only: if it fails the job
        fails with its error, instead of the text of the course going to a provider they did not choose."""
        if chosen is not None:
            return [chosen]
        return self.choices()

    def model_configs(self, api_keys: dict[str, str] | None = None, chosen: "ModelChoice | None" = None) -> list[ModelConfig]:
        """The models in order of use. `api_keys` (by provider) are the asking teacher's own keys, used
        instead of the environment's for the models of that provider."""
        keys = api_keys or {}
        configs = []
        for choice in self.chain_for(chosen):
            config = model_config_for(choice, self)
            key = (keys.get(choice.provider) or "").strip()
            configs.append(config.model_copy(update={"api_key": key}) if key else config)
        return configs


class ModelTestRequest(ModelChoice):
    """A model to try; with an `apiKey` the call is made with that key."""

    api_key: str | None = Field(default=None, max_length=500, repr=False)


class LlmSettingsView(CamelModel):
    settings: LlmSettings
    # Whether each provider can be used: its key is set in the service's environment (never the key)
    keys: dict[str, bool]
    providers: list[str]
    # How each provider is called ("Google Gemini" for gemini)
    provider_names: dict[str, str] = Field(default_factory=dict)
    default_models: dict[str, str]


class ModelTestResult(CamelModel):
    ok: bool
    seconds: float
    reply: str | None = None
    error: str | None = None


class ProviderModels(CamelModel):
    """The models a provider offers for writing text; `error` says why the list could not be read."""

    provider: str
    models: list[str] = Field(default_factory=list)
    error: str | None = None


class OllamaModels(CamelModel):
    models: list[str] = Field(default_factory=list)
    # Model -> "downloading", "done" or the error of its last download
    pulls: dict[str, str] = Field(default_factory=dict)
    error: str | None = None


def keys_present(also: set[str] | frozenset[str] = frozenset()) -> dict[str, bool]:
    """Which providers the service has a key for: in its environment, or (`also`) given with the request."""
    return {
        provider: provider == "ollama" or provider in also or bool(providers.service_key(provider))
        for provider in providers.supported_providers()
    }


def model_config_for(choice: ModelChoice, llm: LlmSettings) -> ModelConfig:
    """LiteLLM routes on the model prefix; cloud API keys are left to it, read from the environment."""
    timeout = llm.timeout
    if choice.provider == "ollama":
        options: dict = {}
        if llm.ollama_context_length:
            options["num_ctx"] = llm.ollama_context_length
        if llm.ollama_thinking != "default":
            # LiteLLM turns reasoning_effort into Ollama's "think": a level turns it on, anything else off
            options["reasoning_effort"] = "none" if llm.ollama_thinking == "off" else llm.ollama_thinking
        # ollama_chat/ uses Ollama's chat endpoint, so the system prompt stays a system message
        return ModelConfig(
            model=f"ollama_chat/{choice.model}", api_base=llm.ollama_base_url, timeout=timeout, options=options or None
        )
    if choice.provider == "nvidia_nim":
        # Reasoning models on NIM (GLM, Nemotron...) think before answering by default, which
        # made each call take ~30-60 s instead of ~2 s; the JSON replies are just as valid
        # without it. Models without the switch ignore the template argument.
        extra_body = None if llm.thinking else {"chat_template_kwargs": {"enable_thinking": False}}
        return ModelConfig(model=f"nvidia_nim/{choice.model}", timeout=timeout, extra_body=extra_body)
    return ModelConfig(model=providers.model_name(choice.provider, choice.model), timeout=timeout)


class LlmSettingsStore:
    """The administrator's settings, or the environment's until there are some."""

    def __init__(self, session_factory: sessionmaker, defaults: LlmSettings) -> None:
        self._session = session_factory
        self.defaults = defaults

    def get(self) -> LlmSettings:
        with self._session() as session:
            row = session.get(SettingRow, SETTING_KEY)
            if row is None:
                return self.defaults
            try:
                return LlmSettings.model_validate(row.value)
            except ValueError:
                # Settings saved by an older version that no longer validate fall back to the environment
                return self.defaults

    def save(self, settings: LlmSettings) -> None:
        value = settings.model_dump(mode="json")
        with self._session.begin() as session:
            row = session.get(SettingRow, SETTING_KEY)
            if row is None:
                session.add(SettingRow(key=SETTING_KEY, value=value))
            else:
                row.value = value

    def view(self) -> LlmSettingsView:
        return LlmSettingsView(
            settings=self.get(),
            keys=keys_present(),
            providers=providers.supported_providers(),
            provider_names={p: providers.provider_name(p) for p in providers.supported_providers()},
            default_models={p: m for p in providers.supported_providers() if (m := self._default(p))},
        )

    @staticmethod
    def _default(provider: str) -> str | None:
        return providers.default_model(provider) or ("llama3.1:8b" if provider == "ollama" else None)


def missing_keys(settings: LlmSettings, also: set[str] | frozenset[str] = frozenset()) -> list[str]:
    """Providers chosen whose key is not in the environment (nor among `also`): calls to them could only fail."""
    present = keys_present(also)
    # The models teachers may pick are for everyone, so they need the service's key too
    chosen = [*settings.choices(), *settings.teacher_models]
    return list(dict.fromkeys(choice.provider for choice in chosen if not present[choice.provider]))
