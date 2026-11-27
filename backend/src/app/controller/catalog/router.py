from typing import Annotated

from fastapi import APIRouter, Query, Request
from pydantic import BaseModel

from app.controller.catalog.offer import OfferResponse
from app.controller.errors import ErrorResponse
from app.domain.errors import CatalogUnavailable
from app.usecase.storefront import Storefront


class CatalogOffersResponse(BaseModel):
    offers: list[OfferResponse]


router = APIRouter(tags=["catalog"])


@router.get(
    "/catalog/offers",
    responses={status: {"model": ErrorResponse} for status in (422, 503)},
)
async def list_catalog_offers(
    request: Request, q: Annotated[str, Query(max_length=200)] = ""
) -> CatalogOffersResponse:
    storefront: Storefront | None = request.app.state.providers.storefront
    if storefront is None:
        raise CatalogUnavailable()
    rows = await storefront.browse(q)
    return CatalogOffersResponse(offers=[OfferResponse.model_validate(row) for row in rows])
