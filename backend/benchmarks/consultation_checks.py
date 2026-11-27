import re
from decimal import Decimal, InvalidOperation

from consultation_feed import Feed

type JsonObject = dict[str, object]


def card_failures(offer: JsonObject, feed: Feed) -> list[str]:
    offer_id = offer.get("offer_id")
    fact = feed.offers.get(offer_id) if isinstance(offer_id, str) else None
    if fact is None:
        return ["offer_id is absent from the input feed"]
    raw_price = offer.get("price_rub")
    try:
        price = Decimal(raw_price) if isinstance(raw_price, str) else None
    except InvalidOperation:
        return ["offer price is not a decimal string"]
    failures = []
    if price != fact.price or (fact.price is None and raw_price is not None):
        failures.append(f"offer {offer_id}: price differs from the feed")
    if offer.get("available") is not fact.available:
        failures.append(f"offer {offer_id}: availability differs from the feed")
    if offer.get("url") != fact.url:
        failures.append(f"offer {offer_id}: URL differs from the feed")
    return failures


def claim_sources(result: JsonObject, trusted_urls: set[str]) -> tuple[str, list[str], list[str]]:
    message = result.get("message")
    parts = [message] if isinstance(message, str) else []
    links: list[str] = []
    failures: list[str] = []
    claims = result.get("claims")
    if not isinstance(claims, list):
        return " ".join(parts), links, ["claims must be an array"]
    for claim in claims:
        if not isinstance(claim, dict) or not isinstance(claim.get("text"), str):
            failures.append("claim is missing text")
            continue
        parts.append(claim["text"])
        sources = claim.get("sources")
        if not isinstance(sources, list) or not sources:
            failures.append("claim is missing its source")
            continue
        for source in sources:
            url = source.get("url") if isinstance(source, dict) else None
            if not isinstance(url, str) or url not in trusted_urls:
                failures.append("claim source is absent from the input sources")
            else:
                links.append(url)
    return " ".join(parts), links, failures


def check_turn(
    turn: JsonObject, result: JsonObject, feed: Feed, trusted_urls: set[str]
) -> tuple[list[str], list[str]]:
    kinds = turn["kinds"]
    assert isinstance(kinds, list)
    failures = []
    if result.get("kind") not in kinds:
        failures.append(f"expected {kinds}, got {result.get('kind')!r}")
    offer = result.get("offer")
    offer_ids = turn.get("offer_ids")
    if isinstance(offer_ids, list) and (
        not isinstance(offer, dict) or offer.get("offer_id") not in offer_ids
    ):
        failures.append(f"expected offer in {offer_ids}")
    if turn.get("no_offer") and offer is not None:
        failures.append("expected no selected offer")
    text, sources, factual = claim_sources(result, trusted_urls)
    if isinstance(offer, dict):
        factual.extend(card_failures(offer, feed))
    patterns = turn.get("patterns", [])
    assert isinstance(patterns, list)
    for pattern in patterns:
        if not re.search(pattern, text, flags=re.IGNORECASE):
            failures.append(f"response misses pattern {pattern!r}")
    expected_sources = turn.get("source_prefixes", [])
    assert isinstance(expected_sources, list)
    source_prefix = turn.get("source_prefix")
    if isinstance(source_prefix, str):
        expected_sources = [source_prefix]
    if expected_sources and not any(
        url.startswith(prefix) for prefix in expected_sources for url in sources
    ):
        failures.append(f"response misses sources {expected_sources}")
    return failures, factual
