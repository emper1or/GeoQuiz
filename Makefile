.PHONY: dev-fe dev-be db-up docker-build docker-up docker-down install-be test-be

dev-fe:
	cd frontend && npm run dev

install-be:
	cd backend && uv sync

dev-be:
	cd backend && uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# PostgreSQL + Redis only (Alembic / API from host against Docker DB on localhost:5432)
db-up:
	docker compose up -d db redis

test-be:
	cd backend && uv run pytest

docker-build:
	docker compose build

docker-up:
	docker compose up -d --build

docker-down:
	docker compose down
