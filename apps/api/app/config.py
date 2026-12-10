from __future__ import annotations

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "BD Blockchain AnchorPay API"
    env: str = "development"
    api_prefix: str = "/api"
    secret_key: str = "dev-change-this-to-a-long-random-string"
    access_token_expire_minutes: int = 480

    database_url: str = "sqlite:///./anchorpay.db"
    auto_create_tables: bool = True
    public_web_url: str = "http://localhost:3000"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    auto_approve_merchants: bool = True
    seed_demo_data: bool = True

    chain_mode: str = "simulated"
    chain_rpc_url: str = "http://127.0.0.1:8545"
    chain_id: int = 31337
    chain_deployment_file: str = "../../contracts/deployments/localhost.json"
    chain_operator_private_key: str = ""
    chain_confirmations: int = 1

    webhook_max_attempts: int = 5
    webhook_timeout_seconds: int = 10
    webhook_worker_enabled: bool = True
    webhook_poll_seconds: int = 10

    demo_admin_email: str = "admin@anchorpay.dev"
    demo_admin_password: str = "Admin123!"
    demo_merchant_email: str = "merchant@anchorpay.dev"
    demo_merchant_password: str = "Merchant123!"

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        # Managed Postgres providers hand out postgres:// or postgresql://
        # URLs. SQLAlchemy would default to psycopg2, while this project
        # installs psycopg 3.
        if isinstance(value, str):
            if value.startswith("postgres://"):
                return "postgresql+psycopg://" + value.removeprefix("postgres://")
            if value.startswith("postgresql://"):
                return "postgresql+psycopg://" + value.removeprefix("postgresql://")
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.env.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
