import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

import uvicorn
from psycopg.conninfo import make_conninfo


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    compose = ["docker", "compose", "-f", "docker-compose.yml", "-f", "compose.host-codex.yaml"]
    output = subprocess.check_output(
        [*compose, "--profile", "container-api", "config", "--format", "json"], cwd=root
    )
    services = json.loads(output)["services"]
    database = services["postgres"]
    db_port = next(p["published"] for p in database["ports"] if p["target"] == 5432)
    upstream = urlsplit(services["frontend"]["environment"]["API_UPSTREAM"])
    os.environ["DATABASE_URL"] = make_conninfo(
        services["backend"]["environment"]["DATABASE_URL"], host="127.0.0.1", port=db_port
    )
    os.environ["LANGUAGE_MODEL"] = "codex"
    uvicorn.run(
        "app.main:create_app",
        factory=True,
        host="127.0.0.1",
        port=upstream.port or 80,
        loop="asyncio:SelectorEventLoop",
    )


if __name__ == "__main__":
    main()
