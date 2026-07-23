from typing import List
from pydantic import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://applicatics_user:App1234*@db:5432/applicatics_db"
    SECRET_KEY: str = "applicatics_clave_secreta_2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    APP_NAME: str = "Applicatics"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "production"
    DEBUG: bool = False
    ALLOWED_ORIGINS: str = "http://localhost,http://localhost:80,http://localhost:3000,http://127.0.0.1"
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_MB: int = 10
    MODEL_PATH: str = "app/ml/modelo_rl.pkl"
    FIRST_ADMIN_EMAIL: str = "admin@applicatics.com"
    FIRST_ADMIN_PASSWORD: str = "Admin1234*"

    @property
    def origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
from pydantic import BaseSettings
from typing import List


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://applicatics_user:App1234*@localhost:5433/applicatics_db"
    SECRET_KEY: str = "applicatics_clave_secreta_2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    APP_NAME: str = "Applicatics"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    ALLOWED_ORIGINS: str = "http://localhost,http://localhost:80,http://localhost:3000,http://127.0.0.1,http://127.0.0.1:3000"
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_MB: int = 10
    MODEL_PATH: str = "app/ml/modelo_rl.pkl"
    FIRST_ADMIN_EMAIL: str = "admin@applicatics.com"
    FIRST_ADMIN_PASSWORD: str = "Admin1234*"

    @property
    def origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()