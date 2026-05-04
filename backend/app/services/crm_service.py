"""EspoCRM synchronization helpers."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import get_settings
from app.models.session import Session

logger = logging.getLogger(__name__)


def _format_espocrm_datetime(value: datetime | None) -> str | None:
    if value is None:
        return None

    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def map_session_to_espocrm(session: Session) -> dict[str, Any]:
    settings = get_settings()

    return {
        settings.espocrm_field_quiz_id: str(session.quiz_id),
        settings.espocrm_field_teacher_id: str(session.teacher_id),
        settings.espocrm_field_code: session.code,
        settings.espocrm_field_status: session.status,
        settings.espocrm_field_started_at: _format_espocrm_datetime(
            session.started_at
        ),
        settings.espocrm_field_ended_at: _format_espocrm_datetime(session.ended_at),
    }


def sync_session_to_espocrm(session: Session) -> None:
    settings = get_settings()
    if not settings.espocrm_enabled:
        return

    if not settings.espocrm_api_key:
        logger.warning("EspoCRM sync is enabled but ESPOCRM_API_KEY is empty")
        return

    base_url = settings.espocrm_base_url.rstrip("/")
    entity_type = settings.espocrm_session_entity_type.strip()
    if not base_url or not entity_type:
        logger.warning("EspoCRM sync is enabled but base URL or entity type is empty")
        return

    payload = map_session_to_espocrm(session)

    try:
        with httpx.Client(
            base_url=f"{base_url}/api/v1",
            headers={
                "Content-Type": "application/json",
                "X-Api-Key": settings.espocrm_api_key,
            },
            timeout=5.0,
        ) as client:
            record_id = _find_espocrm_session_record_id(
                client=client,
                entity_type=entity_type,
                code_field=settings.espocrm_field_code,
                code=session.code,
            )

            if record_id:
                response = client.put(f"/{entity_type}/{record_id}", json=payload)
            else:
                response = client.post(f"/{entity_type}", json=payload)

            response.raise_for_status()
            logger.info(
                "Synced session %s to EspoCRM entity %s record %s",
                session.id,
                entity_type,
                record_id or response.json().get("id"),
            )
    except httpx.HTTPStatusError as exc:
        logger.exception(
            "Failed to sync session %s to EspoCRM: %s",
            session.id,
            exc.response.text,
        )
    except httpx.HTTPError:
        logger.exception("Failed to sync session %s to EspoCRM", session.id)


def _find_espocrm_session_record_id(
    client: httpx.Client,
    entity_type: str,
    code_field: str,
    code: str,
) -> str | None:
    response = client.get(
        f"/{entity_type}",
        params={
            "searchParams": json.dumps(
                {
                    "maxSize": 1,
                    "select": ["id"],
                    "where": [
                        {
                            "type": "equals",
                            "attribute": code_field,
                            "value": code,
                        }
                    ],
                }
            ),
        },
    )
    response.raise_for_status()

    data = response.json()
    records = data.get("list") or []
    if not records:
        return None

    record_id = records[0].get("id")
    return str(record_id) if record_id else None
