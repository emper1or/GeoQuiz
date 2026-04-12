"""WebSocket manager for real-time session updates."""

from __future__ import annotations

import json
from typing import Any

from fastapi import WebSocket


class ConnectionManager:
    """Manages WebSocket connections for session rooms."""

    def __init__(self) -> None:
        # session_id -> list[WebSocket]
        self._rooms: dict[str, list[WebSocket]] = {}

    def join(self, session_id: str, websocket: WebSocket) -> None:
        self._rooms.setdefault(session_id, []).append(websocket)

    def leave(self, session_id: str, websocket: WebSocket) -> None:
        if session_id in self._rooms:
            try:
                self._rooms[session_id].remove(websocket)
            except ValueError:
                pass
            if not self._rooms[session_id]:
                del self._rooms[session_id]

    async def broadcast(self, session_id: str, data: dict[str, Any]) -> None:
        message = json.dumps(data)
        if session_id not in self._rooms:
            return
        dead = []
        for ws in self._rooms[session_id]:
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.leave(session_id, ws)

    async def broadcast_except(
        self, session_id: str, data: dict[str, Any], exclude: WebSocket
    ) -> None:
        message = json.dumps(data)
        if session_id not in self._rooms:
            return
        dead = []
        for ws in self._rooms[session_id]:
            if ws is exclude:
                continue
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.leave(session_id, ws)


manager = ConnectionManager()
