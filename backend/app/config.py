from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Si no se define .env, usa SQLite local para facilitar pruebas iniciales.
    database_url: str = "sqlite:///./certificados.db"
    app_env: str = "development"


settings = Settings()
