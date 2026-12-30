from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Neutral-Ai Procurement Backend"
    app_env: str = "development"
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""
    database_url: str = ""
    allow_dev_auth_bypass: bool = True

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
