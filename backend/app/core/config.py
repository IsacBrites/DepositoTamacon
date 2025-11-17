from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import computed_field
from urllib.parse import quote_plus

class Settings(BaseSettings):
    APP_NAME: str = "Estoque API"
    ENV: str = "dev"

    JWT_SECRET: str
    JWT_ALG: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 15

    AI_API_KEY: str | None = None
    AI_MODEL: str = "deepseek/deepseek-chat"
    AI_BASE_URL: str = "https://openrouter.ai/api/v1"
    AI_TEMPERATURE: float = 0.1
    AI_TIMEOUT_SECONDS: int = 30
    AI_HTTP_REFERER: str | None = None
    AI_CLIENT_TITLE: str | None = None

    DB_USER: str
    DB_PASSWORD: str
    DB_HOST: str = "mysql"
    DB_PORT: int = 3306
    DB_NAME: str
    DB_DRIVER: str = "mysql+pymysql"

    @computed_field
    @property
    def SQLALCHEMY_DATABASE_URI(self) -> str:
        """
        Retorna a URL para SQLAlchemy + pymysql.
        Exemplo:
          mysql+pymysql://user:pass@host:3306/dbname
        """
        user = quote_plus(self.DB_USER)
        pwd = quote_plus(self.DB_PASSWORD)
        host = self.DB_HOST.strip()

        return (
            f"{self.DB_DRIVER}://{user}:{pwd}@{host}:{self.DB_PORT}/{self.DB_NAME}"
            "?charset=utf8mb4"
        )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


settings = Settings()
