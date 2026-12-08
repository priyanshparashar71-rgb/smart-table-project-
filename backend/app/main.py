from contextlib import asynccontextmanager
from datetime import datetime, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config.database import check_db_health, close_db, connect_db
from app.config.settings import UPLOADS_DIR, settings
from app.middleware.error_handler import register_exception_handlers
from app.routes.admin_routes import router as admin_router
from app.routes.auth_routes import router as auth_router
from app.routes.customer_routes import router as customer_router
from app.routes.dashboard_routes import router as dashboard_router
from app.routes.kitchen_routes import router as kitchen_router
from app.routes.menu_routes import router as menu_router
from app.routes.order_routes import router as order_router
from app.routes.review_routes import router as review_router
from app.routes.table_routes import router as table_router
from app.utils.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    connect_db()
    seed_database(silent=True)
    yield
    close_db()


app = FastAPI(
    title=settings.APP_NAME,
    version="3.0.0",
    description="Role-Based Python FastAPI + PyMongo REST API for Smart Table QR (Customer, Admin, Kitchen Portals)",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS configuration compatible with local Vite dev and deployed frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Unified `{ success: false, message }` error responses
register_exception_handlers(app)

# Serve uploaded dish images
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")


@app.get("/", tags=["Health"])
def root():
    return {
        "success": True,
        "name": settings.APP_NAME,
        "status": "running",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "success": True,
        "message": "Smart Table QR Backend is Working",
        "database": check_db_health(),
        "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }


# Register API Routers
app.include_router(auth_router)
app.include_router(customer_router)
app.include_router(admin_router)
app.include_router(kitchen_router)
app.include_router(table_router)
app.include_router(menu_router)
app.include_router(order_router)
app.include_router(review_router)
app.include_router(dashboard_router)
