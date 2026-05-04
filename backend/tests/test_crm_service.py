import uuid
from datetime import datetime, timezone

from app.core.config import get_settings
from app.models.session import Session
from app.services.crm_service import map_session_to_espocrm


def test_map_session_to_espocrm_payload(monkeypatch):
    field_env = {
        "ESPOCRM_FIELD_QUIZ_ID": "quiz_id",
        "ESPOCRM_FIELD_TEACHER_ID": "teacher_id",
        "ESPOCRM_FIELD_CODE": "code",
        "ESPOCRM_FIELD_STATUS": "status",
        "ESPOCRM_FIELD_STARTED_AT": "started_at",
        "ESPOCRM_FIELD_ENDED_AT": "ended_at",
    }
    for key, value in field_env.items():
        monkeypatch.setenv(key, value)

    get_settings.cache_clear()

    quiz_id = uuid.uuid4()
    teacher_id = uuid.uuid4()

    session = Session(
        quiz_id=quiz_id,
        teacher_id=teacher_id,
        code="ABCDEF",
        status="active",
        started_at=datetime(2026, 5, 4, 9, 30, 15, tzinfo=timezone.utc),
        ended_at=None,
    )

    assert map_session_to_espocrm(session) == {
        "quiz_id": str(quiz_id),
        "teacher_id": str(teacher_id),
        "code": "ABCDEF",
        "status": "active",
        "started_at": "2026-05-04 09:30:15",
        "ended_at": None,
    }

    get_settings.cache_clear()
