from fastapi import FastAPI

from backend.app.api.health import router
from backend.app.core.config import Settings


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings or Settings()
    application = FastAPI(title=config.app_name)
    application.include_router(router)
    return application


app = create_app()
