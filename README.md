# GeoQuiz

Educational platform for geography teachers: interactive map-based quizzes with real-time sessions.

Stack: Next.js 14 (frontend), FastAPI (backend), PostgreSQL, Redis, Nginx (Docker).
EspoCRM is included as a separate Docker Compose service backed by MariaDB.

See [docs/architecture.md](docs/architecture.md) and [docs/roadmap.md](docs/roadmap.md).

## Prerequisites

- Node.js 20+ and npm (frontend)
- Python 3.11+ (backend local runs)
- Docker Desktop (optional, for Compose builds and full stack)

## Environment variables

Copy the template and edit values for your machine:

```bash
cp .env.example .env
```

Important keys (see [.env.example](.env.example) for the full list):

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | SQLAlchemy URL; use host `db` inside Compose, `localhost` when running the API on your machine |
| `REDIS_URL` | Redis connection string |
| `SECRET_KEY` | Application secret (generate a strong value for any shared environment) |
| `CORS_ORIGINS` | Comma-separated browser origins allowed by the API |
| `NEXT_PUBLIC_API_URL` | Public API base **including** `/api/v1` (e.g. `http://localhost:8000/api/v1` locally, `http://localhost/api/v1` behind Nginx in Compose) |
| `ESPOCRM_HTTP_PORT` | Host port for EspoCRM web UI, default `8080` |
| `ESPOCRM_DATABASE_*` | MariaDB credentials used only by EspoCRM |
| `ESPOCRM_ADMIN_*` | Initial EspoCRM admin credentials for the first install |
| `ESPOCRM_SITE_URL` | Public EspoCRM URL, e.g. `http://localhost:8080` |
| `ESPOCRM_ENABLED` | Enables backend-to-EspoCRM session sync when set to `true` |
| `ESPOCRM_API_KEY` | API key of an EspoCRM API User with access to the session entity |
| `ESPOCRM_SESSION_ENTITY_TYPE` | EspoCRM entity type used for sessions, default `Session` |
| `ESPOCRM_FIELD_*` | CRM field names used by the session mapper |

Compose reads the same `.env` file when present (variables are interpolated in [docker-compose.yml](docker-compose.yml)).

## Local development

### Prerequisites

Install **uv** (Python package manager):

```bash
# Windows (PowerShell)
powershell -c "irm https://astral.sh/uv/install.ps1 | iex"

# Linux/macOS
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Verify installation:
```bash
uv --version
```

### Setup backend

```bash
make install-be   # Creates .venv and installs dependencies
```

### Run services

Terminal 1 — frontend (http://localhost:3000):

```bash
make dev-fe
```

Terminal 2 — API (http://localhost:8000):

```bash
make dev-be
```

Run backend tests:

```bash
make test-be
```

Ensure PostgreSQL and Redis match `DATABASE_URL` and `REDIS_URL`, or use Docker for `db` and `redis` only.

### Database migrations

With Postgres running and `DATABASE_URL` set, from `backend/`:

```bash
uv run alembic upgrade head
```

This applies migrations including the `users` table (Sprint 1.2) and `quizzes` / `quiz_objects` (Sprint 1.3).

### Auth API (Sprint 1.2)

- `POST /api/v1/auth/register` — JSON body: `email`, `password` (≥8 chars), optional `first_name`, `last_name`, optional `role` (`teacher` \| `student`).
- `POST /api/v1/auth/login` — JSON: `email`, `password`.
- `POST /api/v1/auth/refresh` — JSON: `refresh_token`.
- `GET /api/v1/auth/me` — header `Authorization: Bearer <access_token>`.

### Quiz API (Sprint 1.3, teacher JWT)

- `GET /api/v1/quizzes` — list own quizzes (summary + object counts).
- `POST /api/v1/quizzes` — create (optional nested `objects` with `name`, `latitude`, `longitude`, `order_index`).
- `GET /api/v1/quizzes/{id}` — details including objects.
- `PUT /api/v1/quizzes/{id}` — partial update; if `objects` is sent, it replaces all objects.
- `DELETE /api/v1/quizzes/{id}` — delete quiz and its objects.

Frontend: `/auth/login`, `/auth/register`; teacher workspace under **`/teacher/...`** (dashboard, quiz builder, sessions) requires a session cookie set after login (see `frontend/middleware.ts`). Legacy paths `/dashboard`, `/quizzes/...`, and `/sessions/...` redirect to `/teacher/...`.

## Docker Compose

Requires a running Docker engine (Docker Desktop on Windows).

```bash
make docker-build
make docker-up
```

Entry through Nginx: http://localhost (port `HTTP_PORT`, default 80). API is proxied at `/api/...` (for example `/api/v1/health`).

EspoCRM starts with the same Compose stack and is available at http://localhost:8080 by default (`ESPOCRM_HTTP_PORT`). It uses its own MariaDB container and volumes, so it does not share the GeoQuiz PostgreSQL database. Use the values from `ESPOCRM_ADMIN_USERNAME` and `ESPOCRM_ADMIN_PASSWORD` for the initial login.

To sync GeoQuiz sessions into EspoCRM, create an EspoCRM API User with API Key authentication and access to the session entity. Then set `ESPOCRM_API_KEY`, set `ESPOCRM_ENABLED=true`, and make sure `ESPOCRM_SESSION_ENTITY_TYPE` and `ESPOCRM_FIELD_*` match the entity and field names from Administration > Entity Manager. The backend maps sessions to CRM fields as: `quiz_id`, `teacher_id`, `code`, `status`, `started_at`, `ended_at`.

Validate the compose file without building images:

```bash
docker compose config
```

## Health checks

- API root: `GET http://localhost:8000/health`
- API v1: `GET http://localhost:8000/api/v1/health`
- Readiness (DB + Redis): `GET http://localhost:8000/health/ready`
