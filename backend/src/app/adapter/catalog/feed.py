import gzip
import re
from collections.abc import Generator, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import BinaryIO
from urllib.parse import urlsplit
from xml.etree.ElementTree import Element, iterparse

from app.adapter.catalog.families import identify_family

MISSING = {"", "другое", "другое или отсутствует", "не определено", "не указано", "-", "—"}
EDITION = re.compile(r"\b(standard|advanced|стандартный|расширенный(?:\s+плюс)?)\b", re.IGNORECASE)
PLATFORM = re.compile(r"\b(?:windows|linux|macos|android|ios)\b", re.IGNORECASE)
TERM = re.compile(r"(\d+)\s*(мес|год|года|лет|months?|years?)\b", re.IGNORECASE)
QUANTITIES = (
    ("К-во пользователей до", "user"),
    ("К-во пользователей", "user"),
    ("К-во узлов", "node"),
)
FEATURES = {
    ("pro32-endpoint", "standard"): ("endpoint_protection",),
    ("pro32-endpoint", "advanced"): (
        "endpoint_protection",
        "application_control",
        "usb_control",
        "web_control",
    ),
    ("mdaemon", ""): ("email_server", "webmail"),
}


@dataclass(frozen=True, slots=True)
class FeedOffer:
    offer_id: str
    name: str
    vendor: str | None
    vendor_code: str | None
    url: str
    group_id: str | None
    family_key: str
    family: str
    search_aliases: str
    category_id: str | None
    category_title: str | None
    category: str | None
    edition: str | None
    quantities: tuple[int, ...]
    quantity_unit: str | None
    term_months: int | None
    purchase_type: str | None
    platform: str | None
    price_rub: Decimal | None
    available: bool
    description: str
    parameters: dict[str, list[str]]
    features: tuple[str, ...]


@contextmanager
def open_feed(path: Path) -> Iterator[BinaryIO | gzip.GzipFile]:
    with path.open("rb") as stream:
        compressed = stream.read(2) == b"\x1f\x8b"
        stream.seek(0)
        if compressed:
            with gzip.GzipFile(fileobj=stream) as decoded:
                yield decoded
        else:
            yield stream


def read_feed(path: Path) -> Generator[datetime | FeedOffer, None, None]:
    with open_feed(path) as stream:
        events = iterparse(stream, events=("start", "end"))
        _, root = next(events)
        if root.tag != "yml_catalog":
            raise ValueError("Expected a YML catalog")
        yield timestamp(root.attrib["date"])
        categories: dict[str, str] = {}
        parents = [root]
        for action, element in events:
            if action == "start":
                parents.append(element)
                continue
            parents.pop()
            if element.tag == "category":
                category_id = element.get("id")
                if category_id and element.text:
                    categories[category_id] = element.text.strip()
            elif element.tag == "offer":
                yield parse_offer(element, categories)
            if element.tag in {"offer", "category"}:
                parents[-1].remove(element)
                element.clear()


def timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone(timedelta(hours=3)))
    return parsed.astimezone(UTC)


def parse_offer(element: Element, categories: dict[str, str]) -> FeedOffer:
    offer_id = element.attrib["id"]
    name = optional_text(element, "name")
    url = optional_text(element, "url")
    if not name or not url:
        raise ValueError(f"Incomplete offer {offer_id}")
    parts = urlsplit(url)
    if parts.scheme not in {"http", "https"} or parts.hostname != "store.softline.ru":
        raise ValueError(f"Unexpected offer URL for {offer_id}")
    description = optional_text(element, "description") or ""
    parameters = collect_parameters(element)
    group_id = element.get("group_id") or optional_text(element, "group_id")
    category_id = optional_text(element, "categoryId")
    family = identify_family(name)
    edition = normalize_edition(name, first_value(parameters, "Версия"))
    quantities, quantity_unit = license_quantity(parameters)
    return FeedOffer(
        offer_id=offer_id,
        name=name,
        vendor=optional_text(element, "vendor"),
        vendor_code=optional_text(element, "vendorCode"),
        url=url.rstrip("/") + "/",
        group_id=group_id,
        family_key=family.key
        if family
        else f"group:{group_id}"
        if group_id
        else f"offer:{offer_id}",
        family=family.name if family else group_name(name),
        search_aliases=" ".join(family.aliases) if family else "",
        category_id=category_id,
        category_title=categories.get(category_id or ""),
        category=family.category if family else None,
        edition=edition,
        quantities=quantities,
        quantity_unit=quantity_unit,
        term_months=license_term(first_value(parameters, "Срок действия"), description),
        purchase_type=license_type(name, first_value(parameters, "Тип лицензии")),
        platform=platform_names(
            first_value(parameters, "Совместимая архитектура/платформа"), description
        ),
        price_rub=price(element),
        available=element.get("available") == "true",
        description=description,
        parameters=parameters,
        features=FEATURES.get((family.key, edition or ""), ()) if family else (),
    )


def collect_parameters(element: Element) -> dict[str, list[str]]:
    parameters: dict[str, list[str]] = {}
    for parameter in element.findall("param"):
        key = parameter.get("name")
        value = (parameter.text or "").strip()
        if key and value:
            parameters.setdefault(key, []).append(value)
    return parameters


def group_name(name: str) -> str:
    return re.split(r"\s*\(|\s+лицензия\s", name, maxsplit=1, flags=re.IGNORECASE)[0] or name


def optional_text(element: Element, name: str) -> str | None:
    return (element.findtext(name) or "").strip() or None


def first_value(parameters: dict[str, list[str]], name: str) -> str | None:
    return next((v for v in parameters.get(name, []) if v.casefold() not in MISSING), None)


def normalize_edition(name: str, value: str | None) -> str | None:
    match = EDITION.search(name) or EDITION.search(value or "")
    if not match:
        return value
    edition = match[0].casefold()
    aliases = {
        "стандартный": "standard",
        "расширенный": "advanced",
        "расширенный плюс": "advanced plus",
    }
    return aliases.get(edition, edition)


def license_quantity(parameters: dict[str, list[str]]) -> tuple[tuple[int, ...], str | None]:
    for name, unit in QUANTITIES:
        values = {
            int(value)
            for value in parameters.get(name, [])
            if value.isdecimal() and len(value) <= 9
        }
        if values:
            return tuple(sorted(values)), unit
    return (), None


def license_term(value: str | None, description: str) -> int | None:
    text = value or description_section(description, "Срок действия")
    match = TERM.search(text)
    if not match:
        return None
    count = int(match[1])
    return count * 12 if match[2].casefold().startswith(("г", "л", "y")) else count


def license_type(name: str, value: str | None) -> str | None:
    title = name.casefold()
    label = (value or "").casefold()
    if "просроченн" in title and "продлен" in title:
        return "expired_renewal"
    if "продлен" in label or "продлен" in title or "renewal" in title:
        return "renewal"
    if label in {"полная версия", "подписка", "новая лицензия"}:
        return "new"
    return None


def description_section(description: str, name: str) -> str:
    match = re.search(rf"(?:^|•)\s*{name}:\s*([^•]*)", description, re.IGNORECASE)
    return match[1].strip() if match else ""


def platform_names(value: str | None, description: str) -> str | None:
    section = " ".join((value or "", description_section(description, "Платформа")))
    normalized = {
        "windows": "Windows",
        "linux": "Linux",
        "macos": "macOS",
        "android": "Android",
        "ios": "iOS",
    }
    names = dict.fromkeys(normalized[item.casefold()] for item in PLATFORM.findall(section))
    return ", ".join(names) or None


def price(element: Element) -> Decimal | None:
    if optional_text(element, "currencyId") not in {"RUB", "RUR"}:
        return None
    try:
        value = Decimal(optional_text(element, "price") or "0")
    except InvalidOperation:
        return None
    return value if value.is_finite() and value > 0 else None
