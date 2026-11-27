from fastapi import APIRouter, Request, Response
from pydantic import BaseModel

from app.controller.errors import ErrorResponse
from app.domain.errors import ConsultationUnavailable
from app.usecase.customer_accounts import SESSION_MAX_AGE, CustomerAccounts, CustomerLogin

COOKIE = "morrow_customer"


class CustomerSessionResponse(BaseModel):
    demo_available: bool
    session_id: str | None = None


def accounts_for(request: Request) -> CustomerAccounts | None:
    accounts: CustomerAccounts | None = request.app.state.providers.customers
    return accounts


async def current_customer(request: Request) -> CustomerLogin | None:
    accounts = accounts_for(request)
    return await accounts.authenticate(request.cookies.get(COOKIE)) if accounts else None


router = APIRouter(
    prefix="/customer/session", tags=["customer"], responses={503: {"model": ErrorResponse}}
)


@router.get("")
async def customer_session(request: Request, response: Response) -> CustomerSessionResponse:
    response.headers["Cache-Control"] = "no-store"
    accounts = accounts_for(request)
    if accounts is None:
        return CustomerSessionResponse(demo_available=False)
    login = await current_customer(request)
    return CustomerSessionResponse(
        demo_available=await accounts.demo_available(), session_id=login.id if login else None
    )


@router.post("")
async def sign_in(request: Request, response: Response) -> CustomerSessionResponse:
    accounts = accounts_for(request)
    if accounts is None:
        raise ConsultationUnavailable()
    response.headers["Cache-Control"] = "no-store"
    current = await current_customer(request)
    if current:
        return CustomerSessionResponse(demo_available=True, session_id=current.id)
    started = await accounts.sign_in_demo()
    if started is None:
        raise ConsultationUnavailable()
    login, token = started
    response.set_cookie(
        COOKIE,
        token,
        max_age=SESSION_MAX_AGE,
        path="/api/v1",
        httponly=True,
        samesite="strict",
        secure=request.url.scheme == "https",
    )
    return CustomerSessionResponse(demo_available=True, session_id=login.id)


@router.delete("")
async def sign_out(request: Request, response: Response) -> CustomerSessionResponse:
    response.headers["Cache-Control"] = "no-store"
    accounts = accounts_for(request)
    if accounts:
        await accounts.sign_out(request.cookies.get(COOKIE))
    response.delete_cookie(COOKIE, path="/api/v1", httponly=True, samesite="strict")
    return CustomerSessionResponse(
        demo_available=accounts is not None and await accounts.demo_available()
    )
