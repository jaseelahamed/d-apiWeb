"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useAppStore } from "@/store/useAppStore";

const TRACKED_EVENTS = [
  "notification",
  "new_message",
  "user_online",
  "user_offline",
  "session_requested",
  "session_accepted",
  "session_started",
  "session_rejected",
  "session_cancelled",
  "session_ended",
  "call_low_balance",
  "call_recharge_required",
  "call_partner_recharging",
  "coin_recharged",
  "call_resumed_after_recharge",
  "nearby_activity_created",
  "activity_invitation_received",
  "activity_invitation_accepted",
  "bonus:new",
] as const;

export function useSocketManager() {
  const { socketUrl, activeToken, activeRole, addSocketLog, setSocketConnected } =
    useAppStore();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!activeToken || !socketUrl) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocketConnected(false);
      return;
    }

    const socket = io(socketUrl, {
      auth: { token: activeToken },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      addSocketLog({
        id: `${Date.now()}-connect`,
        timestamp: new Date().toLocaleTimeString(),
        event: "connect",
        payload: { id: socket.id, socketUrl },
        role: activeRole,
      });
    });

    socket.on("disconnect", (reason) => {
      setSocketConnected(false);
      addSocketLog({
        id: `${Date.now()}-disconnect`,
        timestamp: new Date().toLocaleTimeString(),
        event: "disconnect",
        payload: { reason },
        role: activeRole,
      });
    });

    socket.on("connect_error", (err) => {
      setSocketConnected(false);
      addSocketLog({
        id: `${Date.now()}-err`,
        timestamp: new Date().toLocaleTimeString(),
        event: "connect_error",
        payload: { message: err.message },
        role: activeRole,
      });
    });

    TRACKED_EVENTS.forEach((evt) => {
      socket.on(evt, (payload: unknown) => {
        addSocketLog({
          id: `${Date.now()}-${evt}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString(),
          event: evt,
          payload,
          role: activeRole,
        });
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [socketUrl, activeToken, activeRole, addSocketLog, setSocketConnected]);

  return socketRef;
}
