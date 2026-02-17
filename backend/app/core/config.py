from pydantic_settings import BaseSettings
from pydantic import Field
from functools import lru_cache


class Settings(BaseSettings):
    # ─── App ────────────────────────────────────────────────────────────────
    APP_NAME: str = "Formfills.ai"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False
    API_PREFIX: str = "/api/v1"

    # ─── Database ────────────────────────────────────────────────────────────
    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5432/formfills",
        alias="DATABASE_URL",
    )

    # ─── Security ────────────────────────────────────────────────────────────
    SECRET_KEY: str = Field(default="change-me-in-production-to-random-256-bit-key")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # ─── Encryption (for storing API keys) ──────────────────────────────────
    ENCRYPTION_KEY: str = Field(default="")  # Fernet key — generate with Fernet.generate_key()

    # ─── OpenAI ─────────────────────────────────────────────────────────────
    OPENAI_API_KEY: str = Field(default="")
    OPENAI_MODEL: str = "gpt-4o"
    OPENAI_EMBEDDING_MODEL: str = "text-embedding-3-small"

    # ─── Pinecone ────────────────────────────────────────────────────────────
    PINECONE_API_KEY: str = Field(default="")
    PINECONE_ENVIRONMENT: str = Field(default="us-east-1-aws")
    PINECONE_INDEX: str = Field(default="formfills-index")

    # ─── Google Cloud ────────────────────────────────────────────────────────
    GOOGLE_CLIENT_ID: str = Field(default="")
    GOOGLE_CLIENT_SECRET: str = Field(default="")
    GOOGLE_API_KEY: str = Field(default="")

    # ─── AWS S3 ──────────────────────────────────────────────────────────────
    AWS_ACCESS_KEY_ID: str = Field(default="")
    AWS_SECRET_ACCESS_KEY: str = Field(default="")
    AWS_BUCKET_NAME: str = Field(default="formfills-storage")
    AWS_REGION: str = Field(default="us-east-1")

    # ─── Upload limits ───────────────────────────────────────────────────────
    MAX_UPLOAD_SIZE_MB: int = 50
    ALLOWED_EXTENSIONS: list[str] = [".pdf", ".docx", ".csv", ".txt"]

    # ─── CORS ────────────────────────────────────────────────────────────────
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "https://formfills.ai"]

    class Config:
        env_file = ".env"
        populate_by_name = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
