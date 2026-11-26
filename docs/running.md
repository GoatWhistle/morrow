# Running and testing the project

The starter has a frontend and a FastAPI backend. Its implemented endpoint is
`GET /api/v1/health`. Add domain scenarios, seed data and migrations as the project grows.

## Start the stand

From the root, with Docker and Compose v2:

```sh
cp .env.example .env
docker buildx bake
docker compose up
```

Open the [frontend](http://localhost:8080) or the [API documentation](http://localhost:8000/docs).
Bake builds the images; Compose uses local images named
`<COMPOSE_PROJECT_NAME>-{backend,frontend}:<TAG>`. Initial dependency installation and image
builds require network access. Services read runtime variables from `.env` when present.

The default backend runs with local deterministic decisions. To include the optional language
model SDKs, use `LLM=true docker buildx bake` in a POSIX shell before starting Compose.
Bake reads `LLM`, `TAG`, `SITE_URL` and `COMPOSE_PROJECT_NAME` from the shell environment.

## Develop locally

Use Node.js 22.18+ and npm. In `frontend/` run `npm ci` and `npm run dev`. Vite prints the URL.
For the backend install [uv](https://docs.astral.sh/uv/). In `backend/` run:

```sh
uv sync
uv run uvicorn app.main:create_app --factory --reload
```

To omit the optional SDKs, pass `--no-group llm` to both uv commands.

## Verify the frontend

From `frontend/`:

```sh
npm ci
npx playwright install chromium webkit
npm run verify:full
```

The full run checks project rules, types, lint, unit tests and the production build, then runs
Playwright against Vite (port 15179) and the actual FastAPI service (port 8179). Playwright
starts and stops both. Local backend startup uses uv with the locked runtime dependencies in an
isolated environment, the lexical provider and no language model.

| Command or setting | When to use it |
| --- | --- |
| `npm run verify` | Rules, typecheck, lint, unit tests and build during development |
| `npm run e2e` | Browser journeys and axe checks on desktop Chromium, Android Chromium and iOS WebKit profiles |
| `npm run e2e -- --project=ios` | Iterate on one browser profile; the other projects are `android` and `chromium` |
| `E2E_BASE_URL` | Target an existing test stand, for example `http://localhost:8080`; the runner leaves its servers running |
| `API_URL` | Point the local Vite proxy at an existing backend, starting only the frontend |
| `npx playwright show-report` | Open the HTML report with phone captures, failure screenshots and traces |

The starter exercises 404 recovery, persisted language and theme, a failed request followed by
retry against the real API, reflow and touch activation. Add the project's seeded jury scenario
as soon as the domain endpoint exists. Record physical-device evidence separately for system
keyboards, cameras and gestures when the product uses them.

## Backend and presentation checks

In `backend/` run:

```sh
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest tests/unit
uv run pytest tests/integration
```

Unit tests work without storage or network calls. Integration tests use the local infrastructure
their scenarios require. `uv run pytest` runs both groups. Adapter unit tests substitute the SDK
call. A live provider check requires credentials, incurs provider cost and runs on explicit request.

In `presentation/` run `npm ci`, `npm run build` and `npm run speech:check`.

## Configuration and troubleshooting

| Variable | Default | Effect |
| --- | --- | --- |
| `DECISION_MODEL` | `lexical` | Local implementation or `system_one` for the HTTP decision model |
| `DECISION_MODEL_URL` | `https://api.typesafe.ai` | Base URL for the System One `/v1/systemone` contract |
| `DECISION_MODEL_API_KEY` | empty | Optional authorization for the decision model |
| `DECISION_MODEL_TIMEOUT_S` | `10` | Model request timeout in seconds |
| `LANGUAGE_MODEL` | `none` | Language provider identifier from [LanguageProvider](../backend/src/app/settings.py) |
| `BACKEND_PORT`, `FRONTEND_PORT` | `8000`, `8080` | Compose host ports |
| `LLM`, `TAG` | `false`, `latest` | Optional SDKs and image tag at build time |

If a Compose port is occupied, set its host port in `.env`. If the API card reports an error,
check `docker compose ps backend`, `docker compose logs backend` and `API_UPSTREAM`. Invalid
provider settings name the variable and supported values at startup. For missing images, rerun
Bake with the same project name and tag. For missing browser binaries, repeat the Playwright
install command above. On a Linux runner use `npx playwright install --with-deps chromium webkit`
if system browser libraries are missing.

[Documentation index](README.md) · [Project README](../README.md)
