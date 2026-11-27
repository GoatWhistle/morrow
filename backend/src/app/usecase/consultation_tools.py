from typing import cast
from urllib.parse import urlsplit

from app.usecase.consultation_types import Claim, Dialogue, Locale, Result

type Offer = dict[str, object]


def offers_in(result: dict[str, object]) -> list[Offer]:
    return [
        offer
        for family in cast(list[dict[str, object]], result.get("families", []))
        for offer in cast(list[Offer], family.get("variants", []))
    ]


def source_from(title: object, url: object) -> dict[str, str]:
    if not isinstance(title, str) or not isinstance(url, str):
        raise TypeError
    if urlsplit(url).scheme != "https" or not urlsplit(url).hostname:
        raise ValueError
    return {"title": title, "url": url}


def source_for(offer: Offer) -> dict[str, str]:
    return source_from(offer.get("name"), offer.get("url"))


def compatible(offer: Offer, dialogue: Dialogue) -> bool:
    for key in ("family_key", "term_months", "purchase_type", "quantity_unit", "edition"):
        requirement = dialogue.requirements.get(key)
        observed = offer.get(key)
        if requirement is not None and (
            observed is None or str(requirement).casefold() != str(observed).casefold()
        ):
            return False
    platform = dialogue.requirements.get("platform")
    platforms = {part.strip().casefold() for part in str(offer.get("platform") or "").split(",")}
    if platform is not None and str(platform).casefold() not in platforms:
        return False
    quantity = dialogue.requirements.get("quantity")
    if isinstance(quantity, int):
        capacity = offer.get("quantity")
        if not isinstance(capacity, int) or capacity < quantity:
            return False
        tiers = cast(list[int], offer.get("supported_quantities", []))
        if len(tiers) > 1 and quantity not in tiers:
            return False
    feature = dialogue.requirements.get("feature")
    return not (feature and feature not in cast(list[str], offer.get("features", [])))


def localized(locale: Locale, ru: str, en: str) -> str:
    return ru if locale == "ru" else en


def offer_for_quantity(offer: Offer, dialogue: Dialogue) -> Offer:
    requested = dialogue.requirements.get("quantity")
    tiers = cast(list[int], offer.get("supported_quantities", []))
    if len(tiers) > 1 and isinstance(requested, int) and requested in tiers:
        return {**offer, "quantity": requested}
    return offer


def offer_card(dialogue: Dialogue, offer: Offer, locale: Locale, claims: list[Claim]) -> Result:
    dialogue.selected_offer_id = identifier(offer)
    dialogue.clear_question()
    message = localized(
        locale, "Подобрал позицию по указанным условиям.", "This offer matches your requirements."
    )
    if offer.get("available") is False:
        message = localized(
            locale,
            "Позиция найдена. Доступность требует уточнения.",
            "I found this offer. Availability needs confirmation.",
        )
    return Result("recommend", message, claims, offer)


FACT_LABELS = {
    "name": ("Название", "Product"),
    "edition": ("Редакция", "Edition"),
    "quantity": ("Количество по лицензии", "License quantity"),
    "quantity_unit": ("Единица лицензирования", "License unit"),
    "platform": ("Платформа", "Platform"),
    "purchase_type": ("Тип лицензии", "License type"),
    "term_months": ("Срок лицензии", "License term"),
    "price_rub": ("Цена по каталогу", "Catalog price"),
    "available": ("Доступность", "Availability"),
    "features": ("Функции", "Features"),
}


def offer_facts(offer: Offer, locale: Locale) -> tuple[dict[str, object], dict[str, Claim]]:
    source = source_for(offer)
    facts: dict[str, object] = {}
    claims: dict[str, Claim] = {}
    for key, labels in FACT_LABELS.items():
        value = offer.get(key)
        fact_id = f"offer:{identifier(offer)}:{key}"
        facts[fact_id] = value
        label = localized(locale, *labels)
        rendered = fact_value(key, value, locale)
        claims[fact_id] = Claim(f"{label} — {rendered}.", [source])
    return facts, claims


def fact_value(key: str, value: object, locale: Locale) -> str:
    if key == "price_rub":
        if value is None:
            return localized(locale, "по запросу", "on request")
        return localized(locale, f"{value} ₽", f"RUB {value}")
    if key == "available":
        return (
            localized(locale, "доступно по данным каталога", "available in the catalog")
            if value is True
            else localized(locale, "требует уточнения", "needs confirmation")
        )
    if value is None or value == []:
        return localized(locale, "нет данных в каталоге", "no catalog data")
    if key == "term_months":
        return localized(locale, f"{value} мес", f"{value} months")
    if key in ("purchase_type", "quantity_unit"):
        labels = {
            "new": ("новая лицензия", "new license"),
            "renewal": ("продление", "renewal"),
            "expired_renewal": ("продление просроченной лицензии", "expired license renewal"),
            "user": ("пользователь", "user"),
            "node": ("рабочая станция", "workstation"),
        }
        return localized(locale, *labels.get(str(value), (str(value), str(value))))
    if isinstance(value, list):
        return ", ".join(map(str, value))
    return str(value)


def identifier(offer: Offer) -> str:
    return str(offer["offer_id"])
