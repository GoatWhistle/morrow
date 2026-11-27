import os

import httpx


def test_storefront_browses_and_finds_offers_in_the_active_snapshot() -> None:
    with httpx.Client(base_url=os.getenv("API_URL", "http://localhost:8000"), timeout=10) as client:
        response = client.get("/api/v1/catalog/offers")
        response.raise_for_status()
        offers = response.json()["offers"]
        assert 1 < len(offers) <= 12
        assert len({offer["family"] for offer in offers}) > 1
        assert len({offer["snapshot_at"] for offer in offers}) == 1
        featured = next(offer for offer in offers if offer["vendor_code"])
        for key in ("offer_id", "vendor_code"):
            response = client.get("/api/v1/catalog/offers", params={"q": featured[key]})
            response.raise_for_status()
            assert featured["offer_id"] in {
                offer["offer_id"] for offer in response.json()["offers"]
            }

        response = client.get("/api/v1/catalog/offers", params={"q": "PRO32"})
        response.raise_for_status()
        assert any("pro32" in offer["name"].lower() for offer in response.json()["offers"])
        response = client.get("/api/v1/catalog/offers", params={"q": "missing_product_qxyzz877"})
        response.raise_for_status()
        assert response.json() == {"offers": []}
