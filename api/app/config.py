from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    moonshot_api_key: str
    moonshot_base_url: str = "https://api.moonshot.cn/v1"
    database_url: str = "postgresql+asyncpg://aletheia:aletheia@localhost:5432/aletheia"

    tavily_api_key: str | None = None
    reddit_client_id: str | None = None
    reddit_client_secret: str | None = None
    apify_token: str | None = None
    firecrawl_api_key: str | None = None

    agent_model: str = "kimi-k2.6"
    agent_max_iterations: int = 12
    agent_max_findings: int = 40


@lru_cache
def get_settings() -> Settings:
    return Settings()
