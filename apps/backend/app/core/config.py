from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Neutral-Ai Procurement Backend"
    app_env: str = "development"
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""
    database_url: str = ""
    allow_dev_auth_bypass: bool = False
    cors_allowed_origins: str = "http://localhost:3000,http://localhost:5173"

    # RAG / Gemini settings (mirrored with app.rag.settings)
    gemini_api_key: str = ""
    gemini_embedding_model: str = "gemini-embedding-2-preview"
    gemini_embedding_dimensions: int = 768
    gemini_generation_model: str = "gemini-2.5-flash"
    rag_top_k: int = 5
    rag_similarity_threshold: float = 0.45

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_allowed_origins.split(",") if o.strip()]


settings = Settings()
