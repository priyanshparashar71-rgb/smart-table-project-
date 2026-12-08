import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_PATH = BASE_DIR / ".env"
load_dotenv(dotenv_path=ENV_PATH)

UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


class Settings:
    APP_NAME: str = "Smart Table QR – Restaurant Management System API"
    PORT: int = int(os.getenv("PORT", "5000"))
    MONGODB_URI: str = os.getenv("MONGODB_URI", "")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "smart_table_qr")
    JWT_SECRET: str = os.getenv("JWT_SECRET", "")
    JWT_EXPIRES_IN: str = os.getenv("JWT_EXPIRES_IN", "7d")
    FRONTEND_BASE_URL: str = os.getenv(
        "FRONTEND_BASE_URL", os.getenv("FRONTEND_URL", "http://localhost:5173")
    ).rstrip("/")
    FRONTEND_URL: str = os.getenv(
        "FRONTEND_URL", os.getenv("FRONTEND_BASE_URL", "http://localhost:5173")
    ).rstrip("/")
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@smarttableqr.com")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "Admin@1234")
    KITCHEN_EMAIL: str = os.getenv("KITCHEN_EMAIL", "kitchen@smarttableqr.com")
    KITCHEN_PASSWORD: str = os.getenv("KITCHEN_PASSWORD", "Kitchen@1234")
    APP_ENV: str = os.getenv("NODE_ENV", os.getenv("APP_ENV", "development"))

    @property
    def allowed_origins(self) -> list[str]:
        origins = {
            self.FRONTEND_BASE_URL,
            self.FRONTEND_URL,
            "http://localhost:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5173",
        }
        return [o for o in origins if o]


settings = Settings()
