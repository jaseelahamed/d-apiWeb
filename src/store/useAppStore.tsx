"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import { ApiLogEntry, AppTab, SessionRole, SocketLogEntry, UserSession } from "@/types/api";

const DEFAULT_API_URL = "http://localhost:3000/api/v1";
// const DEFAULT_API_URL = "https://datingbackend.seclobtechnologies.com/api/v1";

interface AppState {
  apiBaseUrl: string;
  socketUrl: string;
  activeRole: SessionRole;
  sessions: Record<SessionRole, UserSession | null>;
  activeToken: string;
  activeUserId: string;
  apiLogs: ApiLogEntry[];
  socketLogs: SocketLogEntry[];
  inspectorOpen: boolean;
  activeTab: AppTab;
  selectedConversationId: string;
  selectedProfileUserId: string;
  socketConnected: boolean;
  lastSocketEvent: { event: string; payload: unknown; ts: number } | null;
}

interface AppContextValue extends AppState {
  setApiBaseUrl: (url: string) => void;
  setActiveRole: (role: SessionRole) => void;
  setSession: (role: SessionRole, session: UserSession | null) => void;
  addApiLog: (log: ApiLogEntry) => void;
  clearApiLogs: () => void;
  addSocketLog: (log: SocketLogEntry) => void;
  clearSocketLogs: () => void;
  setInspectorOpen: (open: boolean) => void;
  setActiveTab: (tab: AppTab) => void;
  setSelectedConversationId: (id: string) => void;
  setSelectedProfileUserId: (id: string) => void;
  setSocketConnected: (connected: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function deriveSocketUrl(apiUrl: string): string {
  return apiUrl.replace(/\/api\/v1\/?$/, "").replace(/\/+$/, "");
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>(DEFAULT_API_URL);
  const [activeRole, setActiveRole] = useState<SessionRole>("customer");
  const [sessions, setSessions] = useState<Record<SessionRole, UserSession | null>>({
    customer: null,
    executive: null,
  });
  const [apiLogs, setApiLogs] = useState<ApiLogEntry[]>([]);
  const [socketLogs, setSocketLogs] = useState<SocketLogEntry[]>([]);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<AppTab>("auth");
  const [selectedConversationId, setSelectedConversationId] = useState<string>("");
  const [selectedProfileUserId, setSelectedProfileUserId] = useState<string>("");
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [lastSocketEvent, setLastSocketEvent] = useState<{
    event: string;
    payload: unknown;
    ts: number;
  } | null>(null);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const savedUrl = localStorage.getItem("qa_api_base_url");
      if (savedUrl) {
        setApiBaseUrlState(savedUrl);
      } else if (typeof window !== "undefined" && !window.location.hostname.includes("localhost")) {
        setApiBaseUrlState("/api/v1");
      }
      const savedSessions = localStorage.getItem("qa_sessions");
      if (savedSessions) setSessions(JSON.parse(savedSessions));
      const savedRole = localStorage.getItem("qa_active_role") as SessionRole | null;
      if (savedRole === "customer" || savedRole === "executive") setActiveRole(savedRole);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setApiBaseUrl = useCallback((url: string) => {
    setApiBaseUrlState(url);
    try {
      localStorage.setItem("qa_api_base_url", url);
    } catch {}
  }, []);

  const handleSetActiveRole = useCallback((role: SessionRole) => {
    setActiveRole(role);
    try {
      localStorage.setItem("qa_active_role", role);
    } catch {}
  }, []);

  const setSession = useCallback((role: SessionRole, session: UserSession | null) => {
    setSessions((prev) => {
      const next = { ...prev, [role]: session };
      try {
        localStorage.setItem("qa_sessions", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const addApiLog = useCallback((log: ApiLogEntry) => {
    setApiLogs((prev) => [log, ...prev].slice(0, 100));
  }, []);

  const clearApiLogs = useCallback(() => setApiLogs([]), []);

  const addSocketLog = useCallback((log: SocketLogEntry) => {
    setSocketLogs((prev) => [log, ...prev].slice(0, 100));
    setLastSocketEvent({ event: log.event, payload: log.payload, ts: Date.now() });
  }, []);

  const clearSocketLogs = useCallback(() => setSocketLogs([]), []);

  const socketUrl = useMemo(() => deriveSocketUrl(apiBaseUrl), [apiBaseUrl]);
  const activeToken = sessions[activeRole]?.accessToken || "";
  const activeUserId = sessions[activeRole]?.userId || "";

  const value: AppContextValue = {
    apiBaseUrl,
    socketUrl,
    activeRole,
    sessions,
    activeToken,
    activeUserId,
    apiLogs,
    socketLogs,
    inspectorOpen,
    activeTab,
    selectedConversationId,
    selectedProfileUserId,
    socketConnected,
    lastSocketEvent,
    setApiBaseUrl,
    setActiveRole: handleSetActiveRole,
    setSession,
    addApiLog,
    clearApiLogs,
    addSocketLog,
    clearSocketLogs,
    setInspectorOpen,
    setActiveTab,
    setSelectedConversationId,
    setSelectedProfileUserId,
    setSocketConnected,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppStore must be used within AppProvider");
  return ctx;
}
