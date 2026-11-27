from collections.abc import Iterable
from datetime import datetime
from decimal import Decimal
from typing import cast

from psycopg.rows import DictRow

MATCH_DIMENSIONS = (
    "family_key",
    "quantity_unit",
    "term_months",
    "purchase_type",
    "platform",
    "edition",
)


def get_quantities(row: DictRow) -> list[int]:
    return cast(list[int], row["quantities"])


def supported_quantity(row: DictRow, requested: object) -> int | None:
    quantities = get_quantities(row)
    if not quantities:
        return None
    if not isinstance(requested, int):
        return quantities[-1]
    return next((quantity for quantity in quantities if quantity >= requested), quantities[-1])


def map_offer(row: DictRow, requirements: dict[str, str | int]) -> dict[str, object]:
    keys = (
        "offer_id",
        "family_key",
        "name",
        "vendor",
        "vendor_code",
        "url",
        "group_id",
        "family",
        "category",
        "category_id",
        "edition",
        "quantity_unit",
        "term_months",
        "purchase_type",
        "platform",
        "available",
        "features",
    )
    price: Decimal | None = row["price_rub"]
    snapshot: datetime = row["snapshot_at"]
    return (
        {key: row[key] for key in keys}
        | {
            "quantity": supported_quantity(row, requirements.get("quantity")),
            "supported_quantities": get_quantities(row),
            "price_rub": format(price.normalize(), "f") if price is not None else None,
            "snapshot_at": snapshot.isoformat(),
        }
        | {key: row[key] for key in ("description", "parameters") if key in row}
    )


def constraint_gaps(row: DictRow, requirements: dict[str, str | int]) -> list[str]:
    gaps = [
        f"{key}:{'unknown' if row[key] is None else 'mismatch'}"
        for key in MATCH_DIMENSIONS
        if key in requirements and not matches(row[key], requirements[key], key)
    ]
    quantity = requirements.get("quantity")
    if isinstance(quantity, int):
        values = get_quantities(row)
        if not values:
            gaps.append("quantity:unknown")
        elif (len(values) > 1 and quantity not in values) or quantity > values[-1]:
            gaps.append("quantity:mismatch")
    feature = requirements.get("feature")
    if feature and feature not in row["features"]:
        gaps.append("feature:unknown")
    return gaps


def matches(observed: object, expected: str | int, key: str) -> bool:
    if key == "platform" and isinstance(observed, str):
        return str(expected).casefold() in {part.strip().casefold() for part in observed.split(",")}
    return str(observed).casefold() == str(expected).casefold()


def offer_rank(
    row: DictRow, requirements: dict[str, str | int], named: bool
) -> tuple[int, float, int, int, str]:
    requested = requirements.get("quantity")
    quantity = supported_quantity(row, requested)
    slack = abs(quantity - requested) if isinstance(requested, int) and quantity else 1000000
    exact = 0 if row["score"] == 1.0 and not row.get("search_aliases") else 1
    return (
        0 if row["available"] else 1,
        -float(row["score"]) if named else float(exact),
        slack,
        0 if row["price_rub"] is not None else 1,
        str(row["offer_id"]),
    )


def group_offers(
    rows: Iterable[DictRow], requirements: dict[str, str | int], named: bool
) -> dict[str, object]:
    families: dict[str, dict[str, object]] = {}
    alternatives: list[tuple[int, dict[str, object]]] = []
    signatures: dict[str, set[tuple[object, ...]]] = {}
    for row in sorted(rows, key=lambda row: offer_rank(row, requirements, named)):
        offer = map_offer(row, requirements)
        gaps = constraint_gaps(row, requirements)
        if gaps:
            alternatives.append((len(gaps), offer | {"gaps": gaps}))
            continue
        key = str(row["family_key"])
        if key not in families:
            if len(families) == 5:
                continue
            families[key] = {"name": row["family"], "family_key": key, "variants": []}
            signatures[key] = set()
        signature = tuple(
            offer[name]
            for name in (
                "edition",
                "quantity",
                "quantity_unit",
                "term_months",
                "purchase_type",
                "platform",
            )
        )
        variants = cast(list[dict[str, object]], families[key]["variants"])
        if len(variants) < 6 and signature not in signatures[key]:
            variants.append(offer)
            signatures[key].add(signature)
    alternatives.sort(key=lambda entry: entry[0])
    return {
        "families": list(families.values()),
        "alternatives": [] if families else [offer for _, offer in alternatives[:3]],
    }
