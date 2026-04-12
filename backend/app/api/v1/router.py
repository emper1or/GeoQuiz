from fastapi import APIRouter

from app.api.v1 import answers, auth, classrooms, quizzes, results, sessions

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(quizzes.router, prefix="/quizzes", tags=["quizzes"])
api_router.include_router(sessions.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(answers.router, prefix="/answers", tags=["answers"])
api_router.include_router(results.router, tags=["results"])
api_router.include_router(classrooms.router, tags=["classrooms"])


@api_router.get("/health", tags=["health"])
def api_health() -> dict[str, str]:
    return {"status": "ok"}
