from dataclasses import asdict, dataclass
from datetime import UTC, date, datetime
from hashlib import sha256
from secrets import token_urlsafe
from typing import Protocol

DEMO_ACCOUNT = "demo"
SESSION_MAX_AGE = 12 * 60 * 60


@dataclass(frozen=True, slots=True, kw_only=True)
class CustomerLogin:
    id: str
    account_id: str


@dataclass(frozen=True, slots=True, kw_only=True)
class Purchase:
    offer_id: str
    family_key: str
    product: str
    category: str | None
    edition: str | None
    quantity: int
    quantity_unit: str | None
    expires_on: date

    def summary(self, today: date) -> dict[str, object]:
        return {
            **asdict(self),
            "expires_on": self.expires_on.isoformat(),
            "renewal_type": "expired_renewal" if self.expires_on < today else "renewal",
        }


class CustomerStore(Protocol):
    async def account_exists(self, account_id: str) -> bool: ...

    async def begin(
        self, account_id: str, token_hash: str, max_age: int
    ) -> CustomerLogin | None: ...

    async def find(self, token_hash: str) -> CustomerLogin | None: ...

    async def find_by_id(self, login_id: str) -> CustomerLogin | None: ...

    async def end(self, token_hash: str) -> None: ...

    async def purchases(self, account_id: str) -> list[Purchase]: ...


class CustomerAccounts:
    def __init__(self, store: CustomerStore) -> None:
        self._store = store

    async def demo_available(self) -> bool:
        return await self._store.account_exists(DEMO_ACCOUNT)

    async def sign_in_demo(self) -> tuple[CustomerLogin, str] | None:
        token = token_urlsafe(32)
        login = await self._store.begin(DEMO_ACCOUNT, token_hash(token), SESSION_MAX_AGE)
        return (login, token) if login else None

    async def authenticate(self, token: str | None) -> CustomerLogin | None:
        if token is None or len(token) != 43:
            return None
        return await self._store.find(token_hash(token))

    async def sign_out(self, token: str | None) -> None:
        if token is not None and len(token) == 43:
            await self._store.end(token_hash(token))

    async def purchase_summary(self, login: CustomerLogin) -> list[dict[str, object]]:
        today = datetime.now(UTC).date()
        return [
            purchase.summary(today) for purchase in await self._store.purchases(login.account_id)
        ]

    async def purchase_summary_for_login(self, login_id: str) -> list[dict[str, object]] | None:
        login = await self._store.find_by_id(login_id)
        return await self.purchase_summary(login) if login else None


def token_hash(token: str) -> str:
    return sha256(token.encode()).hexdigest()
