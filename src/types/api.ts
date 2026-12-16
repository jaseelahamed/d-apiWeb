export type SessionRole = "customer" | "executive";

export interface UserSession {
  accessToken: string;
  refreshToken?: string;
  userId: string;
  name?: string;
  email?: string;
  isExecutive?: boolean;
}

export interface ApiLogEntry {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  requestHeaders?: Record<string, unknown>;
  requestBody?: unknown;
  status: number | string;
  latencyMs: number;
  responseBody?: unknown;
  error?: string;
}

export interface SocketLogEntry {
  id: string;
  timestamp: string;
  event: string;
  payload: unknown;
  role: SessionRole;
}

export type AppTab =
  | "auth"
  | "feed"
  | "nearby"
  | "likes"
  | "notifications"
  | "chat"
  | "profile";
