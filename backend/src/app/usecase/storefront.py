from typing import Protocol


class OfferShelf(Protocol):
    async def list_offers(self, query: str) -> list[dict[str, object]]: ...


class Storefront:
    def __init__(self, shelf: OfferShelf) -> None:
        self._shelf = shelf

    async def browse(self, query: str) -> list[dict[str, object]]:
        return await self._shelf.list_offers(query.strip())
