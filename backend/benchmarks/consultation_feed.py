import gzip
from dataclasses import dataclass
from decimal import Decimal
from hashlib import file_digest
from pathlib import Path
from xml.etree.ElementTree import Element, iterparse


@dataclass(frozen=True, slots=True)
class CatalogFact:
    price: Decimal | None
    available: bool
    url: str


@dataclass(frozen=True, slots=True)
class Feed:
    snapshot_at: str
    sha256: str
    offers: dict[str, CatalogFact]


def load_feed(path: Path) -> Feed:
    with path.open("rb") as stream:
        signature = stream.read(2)
        stream.seek(0)
        digest = file_digest(stream, "sha256").hexdigest()
    opener = gzip.open if signature == b"\x1f\x8b" else open
    offers: dict[str, CatalogFact] = {}
    snapshot_at = ""
    stack: list[Element] = []
    with opener(path, "rb") as stream:
        for event, node in iterparse(stream, events=("start", "end")):
            if event == "start":
                stack.append(node)
                if node.tag == "yml_catalog":
                    snapshot_at = node.get("date", "")
                continue
            stack.pop()
            if node.tag != "offer":
                continue
            offer_id = node.attrib["id"]
            price_text = node.findtext("price")
            price = Decimal(price_text) if price_text else None
            offers[offer_id] = CatalogFact(
                price=price if price else None,
                available=node.get("available") == "true",
                url=node.findtext("url", ""),
            )
            stack[-1].remove(node)
    if not offers:
        raise ValueError("The feed has no offers")
    return Feed(snapshot_at, digest, offers)
