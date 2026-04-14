"use client";

import { useEffect, useRef, useState, useCallback } from "react";

type WSMessage = {
  type: string;
  data: Record<string, unknown>;
};

type UseSessionWS = {
  isConnected: boolean;
  sendMessage: (msg: Record<string, unknown>) => void;
  lastMessage: WSMessage | null;
  messages: WSMessage[];
};

export function useSessionWS(sessionId: string | null): UseSessionWS {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WSMessage | null>(null);
  const [messages, setMessages] = useState<WSMessage[]>([]);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (!sessionId) return;

    const baseUrl =
      process.env.NEXT_PUBLIC_WS_URL?.replace(/^http/, "ws") ||
      "ws://localhost:8000";

    const ws = new WebSocket(`${baseUrl}/api/v1/sessions/ws/${sessionId}`);

    ws.onopen = () => {
      setIsConnected(true);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      // Reconnect after 3s
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    };

    ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data);
        setLastMessage(msg);
        setMessages((prev) => [...prev.slice(-99), msg]); // Keep last 100
      } catch {
        // ignore parse errors
      }
    };

    wsRef.current = ws;
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      setIsConnected(false);
    };
  }, [sessionId, connect]);

  const sendMessage = useCallback((msg: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  return { isConnected, sendMessage, lastMessage, messages };
}
