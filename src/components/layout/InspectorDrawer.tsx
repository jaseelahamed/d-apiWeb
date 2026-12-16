"use client";

import React, { useState } from "react";
import { Activity, Radio, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

export function InspectorDrawer() {
  const {
    inspectorOpen,
    apiLogs,
    clearApiLogs,
    socketLogs,
    clearSocketLogs,
    socketConnected,
  } = useAppStore();
  const [tab, setTab] = useState<"api" | "socket">("api");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!inspectorOpen) return null;

  return (
    <aside className="w-full lg:w-[420px] xl:w-[460px] shrink-0 border-l border-[#243047] bg-[#0d1320] flex flex-col h-[calc(100vh-57px)] sticky top-[57px]">
      <div className="flex items-center justify-between border-b border-[#243047] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab("api")}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ${
              tab === "api" ? "bg-rose-600 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            API Logs ({apiLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("socket")}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ${
              tab === "socket" ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${socketConnected ? "text-emerald-400" : ""}`} />
            Socket.IO ({socketLogs.length})
          </button>
        </div>
        <button
          type="button"
          onClick={tab === "api" ? clearApiLogs : clearSocketLogs}
          className="text-xs text-gray-400 hover:text-rose-400 flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {tab === "api" ? (
          apiLogs.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-8">
              No API requests yet. Trigger any action to inspect request/response.
            </p>
          ) : (
            apiLogs.map((log) => {
              const isOpen = expandedId === log.id;
              const isOk = typeof log.status === "number" && log.status >= 200 && log.status < 300;
              return (
                <div
                  key={log.id}
                  className="rounded-lg border border-[#243047] bg-[#111827] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : log.id)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[#161f30]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      )}
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 shrink-0">
                        {log.method}
                      </span>
                      <span className="text-xs text-gray-200 truncate font-mono">
                        {log.url.replace(/^https?:\/\/[^/]+/, "")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                          isOk ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="text-[10px] text-gray-500">{log.latencyMs}ms</span>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#243047] p-2.5 space-y-2 bg-[#0b0f19]">
                      <div className="text-[10px] text-gray-400 font-mono break-all">
                        {log.timestamp} • {log.url}
                      </div>
                      {log.requestBody !== undefined && (
                        <div>
                          <div className="text-[10px] font-semibold text-gray-400 mb-1">Request Body</div>
                          <JsonView data={log.requestBody} maxHeight="140px" />
                        </div>
                      )}
                      <div>
                        <div className="text-[10px] font-semibold text-gray-400 mb-1">Response JSON</div>
                        <JsonView data={log.responseBody} maxHeight="220px" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )
        ) : socketLogs.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-8">
            No Socket.IO events yet. Login to connect with auth token.
          </p>
        ) : (
          socketLogs.map((evt) => (
            <div key={evt.id} className="rounded-lg border border-[#243047] bg-[#111827] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-300 font-mono">{evt.event}</span>
                <span className="text-[10px] text-gray-500">
                  {evt.role} • {evt.timestamp}
                </span>
              </div>
              <JsonView data={evt.payload} maxHeight="160px" />
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
