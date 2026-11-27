from fastapi import APIRouter

from app.controller.catalog.router import router as catalog_router
from app.controller.consultation.router import router as consultation_router
from app.controller.customer_accounts import router as customer_accounts_router
from app.controller.health.router import router as health_router
from app.controller.manager.router import customer_router, manager_router
from app.controller.speech import router as speech_router

api_router_v1 = APIRouter(prefix="/api/v1")
api_router_v1.include_router(health_router)
api_router_v1.include_router(catalog_router)
api_router_v1.include_router(consultation_router)
api_router_v1.include_router(customer_accounts_router)
api_router_v1.include_router(customer_router)
api_router_v1.include_router(manager_router)
api_router_v1.include_router(speech_router)
