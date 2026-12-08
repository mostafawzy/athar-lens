from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Athar Lens"
    model_config = SettingsConfigDict(env_prefix="ATHAR_", env_file=".env", extra="ignore")
