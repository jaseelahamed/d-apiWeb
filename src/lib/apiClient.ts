"use client";

import axios, { AxiosRequestConfig } from "axios";
import { useCallback } from "react";
import { useAppStore } from "@/store/useAppStore";
import { SessionRole } from "@/types/api";

// Single-flight lock per role so parallel 401s share one /auth/refresh call
const refreshPromises: Partial<Record<SessionRole, Promise<string | null>>> = {};

export function useApiClient() {
  const { apiBaseUrl, activeToken, activeRole, sessions, setSession, addApiLog } = useAppStore();

  const refreshAccessToken = useCallback(
    async (base: string, role: SessionRole): Promise<string | null> => {
      if (refreshPromises[role]) return refreshPromises[role]!;

      const currentSession = sessions[role];
      const refreshToken = currentSession?.refreshToken;
      if (!refreshToken) return null;

      refreshPromises[role] = (async () => {
        try {
          const res = await axios.post(`${base}/auth/refresh`, { refreshToken });
          const data = res.data?.data;
          const newAccess = data?.tokens?.accessToken ?? data?.accessToken;
          const newRefresh = data?.tokens?.refreshToken ?? data?.refreshToken;
          if (!newAccess) return null;

          setSession(role, {
            ...currentSession,
            accessToken: newAccess,
            refreshToken: newRefresh || refreshToken,
          });
          return newAccess as string;
        } catch {
          setSession(role, null);
          return null;
        } finally {
          delete refreshPromises[role];
        }
      })();

      return refreshPromises[role]!;
    },
    [sessions, setSession]
  );

  const request = useCallback(
    async <T = unknown>(config: AxiosRequestConfig, retried = false): Promise<T> => {
      const start = performance.now();
      const method = (config.method || "GET").toUpperCase();
      const base = apiBaseUrl.replace(/\/+$/, "");
      const path = (config.url || "").startsWith("/") ? config.url : `/${config.url}`;
      const fullUrl = config.url?.startsWith("http") ? config.url : `${base}${path}`;

      const headers: Record<string, string> = {
        ...(config.headers as Record<string, string>),
      };

      if (activeToken && !headers.Authorization) {
        headers.Authorization = `Bearer ${activeToken}`;
      }

      const isFormData = typeof FormData !== "undefined" && config.data instanceof FormData;
      if (!isFormData && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }

      try {
        const response = await axios({
          ...config,
          url: fullUrl,
          headers,
        });

        const latencyMs = Math.round(performance.now() - start);
        addApiLog({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString(),
          method,
          url: fullUrl,
          requestHeaders: headers,
          requestBody: isFormData ? "[FormData]" : config.data,
          status: response.status,
          latencyMs,
          responseBody: response.data,
        });

        return response.data as T;
      } catch (err: unknown) {
        const latencyMs = Math.round(performance.now() - start);
        if (axios.isAxiosError(err)) {
          const status = err.response?.status;
          const isAuthEndpoint =
            path?.startsWith("/auth/refresh") ||
            path?.includes("/login") ||
            path?.includes("/signup");

          if (status === 401 && !retried && !isAuthEndpoint) {
            const newAccess = await refreshAccessToken(base, activeRole);
            if (newAccess) {
              return request<T>(
                {
                  ...config,
                  headers: {
                    ...(config.headers as Record<string, string>),
                    Authorization: `Bearer ${newAccess}`,
                  },
                },
                true
              );
            }
          }

          addApiLog({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            timestamp: new Date().toLocaleTimeString(),
            method,
            url: fullUrl,
            requestHeaders: headers,
            requestBody: isFormData ? "[FormData]" : config.data,
            status: status || "ERR",
            latencyMs,
            responseBody: err.response?.data || err.message,
            error: err.message,
          });
          throw err.response?.data || err;
        }
        throw err;
      }
    },
    [apiBaseUrl, activeToken, activeRole, refreshAccessToken, addApiLog]
  );

  return { request };
}
