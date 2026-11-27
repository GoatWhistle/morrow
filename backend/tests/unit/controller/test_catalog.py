from dataclasses import replace

from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import Settings
from app.usecase.storefront import Storefront


class EmptyShelf:
    def __init__(self) -> None:
        self.queries: list[str] = []

    async def list_offers(self, query: str) -> list[dict[str, object]]:
        self.queries.append(query)
        return []


def test_browsing_requires_catalog_storage() -> None:
    with TestClient(create_app(Settings())) as client:
        response = client.get("/api/v1/catalog/offers")

    assert response.status_code == 503
    assert response.json()["code"] == "catalog_unavailable"


def test_shelf_and_search_use_the_same_offer_collection() -> None:
    shelf = EmptyShelf()
    app = create_app(Settings())
    with TestClient(app) as client:
        app.state.providers = replace(app.state.providers, storefront=Storefront(shelf))
        initial = client.get("/api/v1/catalog/offers")
        missing = client.get("/api/v1/catalog/offers", params={"q": "  missing product  "})
        excessive = client.get("/api/v1/catalog/offers", params={"q": "a" * 201})

    assert initial.json() == missing.json() == {"offers": []}
    assert initial.status_code == missing.status_code == 200
    assert excessive.status_code == 422
    assert shelf.queries == ["", "missing product"]
