import re
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Family:
    key: str
    name: str
    category: str
    pattern: re.Pattern[str]
    aliases: tuple[str, ...]


FAMILIES = (
    Family(
        "mdaemon",
        "MDaemon Messaging Server",
        "mail_server",
        re.compile(r"mdaemon (messaging|email) server", re.IGNORECASE),
        ("mdaemon", "мдаемон", "мдемон", "мдэймон"),
    ),
    Family(
        "pro32-endpoint",
        "PRO32 Endpoint Security",
        "endpoint_security",
        re.compile(r"pro32 endpoint security", re.IGNORECASE),
        ("pro32", "про32"),
    ),
    Family(
        "kaspersky-endpoint",
        "Kaspersky Endpoint Security",
        "endpoint_security",
        re.compile(r"kaspersky endpoint security для бизнеса", re.IGNORECASE),
        ("kaspersky", "касперский", "касперского", "kes"),
    ),
    Family(
        "communigate",
        "CommuniGate Pro",
        "mail_server",
        re.compile(r"communigate pro", re.IGNORECASE),
        ("communigate", "коммунигейт"),
    ),
)


def identify_family(name: str) -> Family | None:
    return next((family for family in FAMILIES if family.pattern.search(name)), None)
