from pydantic import BaseModel


class OfferResponse(BaseModel):
    offer_id: str
    name: str
    family: str
    edition: str | None
    quantity: int | None
    quantity_unit: str | None
    term_months: int | None
    purchase_type: str | None
    platform: str | None
    price_rub: str | None
    available: bool
    url: str
    snapshot_at: str
    vendor_code: str | None
