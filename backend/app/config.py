import json

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Si no se define .env, usa SQLite local para facilitar pruebas iniciales.
    database_url: str = "sqlite:///./certificados.db"
    app_env: str = "development"
    token_secret: str = "certificados-dev-secret"
    cors_origins: str = '["http://localhost:5173", "http://localhost:5174"]'

    @property
    def cors_origins_list(self) -> list[str]:
        try:
            parsed = json.loads(self.cors_origins)
            if isinstance(parsed, list):
                return [str(origin) for origin in parsed]
        except json.JSONDecodeError:
            pass
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
