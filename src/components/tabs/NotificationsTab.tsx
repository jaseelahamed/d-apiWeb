"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, CheckCheck, CheckCircle2, XCircle, Smartphone } from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";

export function NotificationsTab() {
  const { request } = useApiClient();
  const { activeToken } = useAppStore();
  const [tab, setTab] = useState<"all" | "invitations">("all");

  const notifQuery = useQuery({
    queryKey: ["notifications", tab, activeToken],
    queryFn: () =>
      request<{
        data?: {
          notifications?: Array<Record<string, unknown>>;
          unreadCount?: number;
          pendingInvitationsCount?: number;
        };
      }>({ url: `/notifications?tab=${tab}&page=1&limit=20` }),
    enabled: Boolean(activeToken),
  });

  const unreadQuery = useQuery({
    queryKey: ["notifications-unread", activeToken],
    queryFn: () => request({ url: "/notifications/unread-count" }),
    enabled: false,
  });

  const notifications =
    (notifQuery.data?.data?.notifications as Array<Record<string, unknown>>) || [];

  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden">
      {/* Mobile Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-purple-100">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-purple-600" />
          <span className="font-bold text-sm text-gray-900">Notifications</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => unreadQuery.refetch()}
            className="rounded-full bg-purple-100 text-purple-700 px-2.5 py-1 text-[10px] font-semibold"
          >
            Unread
          </button>
          <button
            type="button"
            onClick={async () => {
              await request({ method: "PATCH", url: "/notifications/read-all" });
              notifQuery.refetch();
            }}
            className="rounded-full bg-emerald-100 text-emerald-700 px-2.5 py-1 text-[10px] font-semibold flex items-center gap-1"
          >
            <CheckCheck className="w-3 h-3" /> Read All
          </button>
        </div>
      </div>

      {/* Tabs + Device Token */}
      <div className="flex items-center justify-between px-4 py-2 bg-white/80 border-b border-purple-100">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              tab === "all" ? "bg-purple-600 text-white" : "bg-purple-50 text-gray-600"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setTab("invitations")}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              tab === "invitations" ? "bg-purple-600 text-white" : "bg-purple-50 text-gray-600"
            }`}
          >
            Invitations ({notifQuery.data?.data?.pendingInvitationsCount ?? 0})
          </button>
        </div>
        <button
          type="button"
          disabled={!activeToken}
          onClick={() =>
            request({
              method: "POST",
              url: "/notifications/device-token",
              data: { token: `qa_fcm_${Date.now()}`, platform: "web" },
            })
          }
          className="text-[10px] text-purple-700 font-semibold flex items-center gap-1 hover:underline"
          title="POST /notifications/device-token"
        >
          <Smartphone className="w-3 h-3" /> Push Token
        </button>
      </div>

      {/* List */}
      <div className="p-3 space-y-2.5">
        {notifications.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-8">No notifications.</p>
        ) : (
          notifications.map((n, i) => {
            const nid = String(n.id || n._id || i);
            const isInvite = n.type === "ROOM_INVITATION";
            const invId = String((n.data as Record<string, unknown>)?.invitationId || n.invitationId || "");
            return (
              <div key={nid} className="rounded-2xl bg-white border border-purple-100 p-3 shadow-sm space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-gray-900">
                      {String(n.title || n.message || "Notification")}
                    </div>
                    <div className="text-[11px] text-gray-500">{String(n.body || n.type || "")}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => request({ method: "PATCH", url: `/notifications/${nid}/read` })}
                    className="text-[10px] text-purple-600 font-semibold shrink-0 hover:underline"
                  >
                    Mark Read
                  </button>
                </div>
                {isInvite && invId && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        request({
                          method: "PATCH",
                          url: `/activities/invitations/${invId}`,
                          data: { action: "accept" },
                        })
                      }
                      className="flex-1 rounded-lg bg-purple-600 text-white py-1.5 text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        request({
                          method: "PATCH",
                          url: `/activities/invitations/${invId}`,
                          data: { action: "decline" },
                        })
                      }
                      className="flex-1 rounded-lg border border-purple-200 text-gray-700 py-1.5 text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-500" /> Decline
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
