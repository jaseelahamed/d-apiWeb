"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Radar, CalendarPlus, Send, CheckCircle2, XCircle, MessageCircle } from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";

interface ConnectedModalData {
  conversationId: string;
  connectedUser?: {
    name?: string;
    avatarUrl?: string;
    sharedInterests?: string[];
  };
}

export function NearbyTab() {
  const { request } = useApiClient();
  const { activeToken, setActiveTab, setSelectedConversationId } = useAppStore();
  const [title, setTitle] = useState("Coffee & Walk");
  const [category, setCategory] = useState("coffee");
  const [city, setCity] = useState("Kochi");
  const [activityIdForInvite, setActivityIdForInvite] = useState("");
  const [inviteMessage, setInviteMessage] = useState("Hey, want to join?");
  const [connectedModal, setConnectedModal] = useState<ConnectedModalData | null>(null);

  const radarQuery = useQuery({
    queryKey: ["radar", activeToken],
    queryFn: () =>
      request<{ data?: { users?: Array<Record<string, unknown>> } }>({
        url: "/profile/radar?latitude=10.8505&longitude=76.2711&radiusKm=50&lookingFor=Everyone&role=all",
      }),
    enabled: Boolean(activeToken),
  });

  const nearbyActivitiesQuery = useQuery({
    queryKey: ["activities-nearby", activeToken],
    queryFn: () =>
      request<{ data?: { activities?: Array<Record<string, unknown>> } }>({
        url: "/activities/nearby?latitude=10.8505&longitude=76.2711&radiusKm=50&page=1&limit=20",
      }),
    enabled: Boolean(activeToken),
  });

  const myActivitiesQuery = useQuery({
    queryKey: ["activities-mine", activeToken],
    queryFn: () =>
      request<{ data?: { activities?: Array<Record<string, unknown>> } }>({
        url: "/activities?scope=mine&page=1&limit=20",
      }),
    enabled: Boolean(activeToken),
  });

  const sentInvitesQuery = useQuery({
    queryKey: ["invitations-sent", activeToken],
    queryFn: () =>
      request<{ data?: { invitations?: Array<Record<string, unknown>> } }>({
        url: "/activities/invitations/sent?page=1&limit=20",
      }),
    enabled: Boolean(activeToken),
  });

  const receivedInvitesQuery = useQuery({
    queryKey: ["invitations-received", activeToken],
    queryFn: () =>
      request<{ data?: { invitations?: Array<Record<string, unknown>> } }>({
        url: "/activities/invitations/received?page=1&limit=20",
      }),
    enabled: Boolean(activeToken),
  });

  const createActivityMut = useMutation({
    mutationFn: () =>
      request({
        method: "POST",
        url: "/activities",
        data: {
          title,
          description: "QA test activity",
          category,
          activityDate: new Date(Date.now() + 86400000).toISOString().split("T")[0],
          timeSlot: "18:00",
          locationName: "Marine Drive",
          city,
          latitude: 10.8505,
          longitude: 76.2711,
          maxParticipants: 4,
          visibility: "everyone",
          visibilityRadiusKm: 50,
        },
      }),
    onSuccess: () => {
      myActivitiesQuery.refetch();
      nearbyActivitiesQuery.refetch();
    },
  });

  const respondInviteMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "decline" | "cancel" }) =>
      request<{ data?: ConnectedModalData }>({
        method: "PATCH",
        url: `/activities/invitations/${id}`,
        data: { action },
      }),
    onSuccess: (res, vars) => {
      receivedInvitesQuery.refetch();
      sentInvitesQuery.refetch();
      if (vars.action === "accept" && res?.data?.conversationId) {
        setConnectedModal(res.data);
      }
    },
  });

  const radarUsers = (radarQuery.data?.data?.users as Array<Record<string, unknown>>) || [];
  const myActivities = (myActivitiesQuery.data?.data?.activities as Array<Record<string, unknown>>) || [];
  const sentInvites = (sentInvitesQuery.data?.data?.invitations as Array<Record<string, unknown>>) || [];
  const receivedInvites =
    (receivedInvitesQuery.data?.data?.invitations as Array<Record<string, unknown>>) || [];

  return (
    <div className="space-y-4">
      {/* Connected Modal */}
      {connectedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="qa-card max-w-sm w-full space-y-3 border-emerald-500/50 text-center">
            <h3 className="text-base font-bold text-emerald-300">
              You & {connectedModal.connectedUser?.name || "Partner"} are connected!
            </h3>
            {connectedModal.connectedUser?.sharedInterests && (
              <p className="text-xs text-gray-300">
                Shared: {connectedModal.connectedUser.sharedInterests.join(", ")}
              </p>
            )}
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedConversationId(connectedModal.conversationId);
                  setConnectedModal(null);
                  setActiveTab("chat");
                }}
                className="qa-btn qa-btn-emerald"
              >
                <MessageCircle className="w-4 h-4" /> Start Chatting
              </button>
              <button
                type="button"
                onClick={() => setConnectedModal(null)}
                className="qa-btn qa-btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Radar Scanner */}
        <div className="qa-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Radar className="w-4 h-4 text-emerald-400" /> Radar Scanner ({radarUsers.length})
            </h2>
            <button
              type="button"
              onClick={() => radarQuery.refetch()}
              className="qa-btn qa-btn-secondary py-1 px-2 text-xs"
            >
              Scan
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={activityIdForInvite}
              onChange={(e) => setActivityIdForInvite(e.target.value)}
              placeholder="Activity ID for Invite"
              className="qa-input"
            />
            <input
              value={inviteMessage}
              onChange={(e) => setInviteMessage(e.target.value)}
              placeholder="Invite message"
              className="qa-input"
            />
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {radarUsers.map((u, idx) => {
              const uid = String(u.id || u._id || idx);
              return (
                <div
                  key={uid}
                  className="flex items-center justify-between rounded bg-[#0d1320] border border-[#243047] px-3 py-2"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{String(u.name || "User")}</div>
                    <div className="text-[11px] text-gray-400">
                      {String(u.role || "")} • {String(u.distanceText || "")}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!activityIdForInvite}
                    onClick={() =>
                      request({
                        method: "POST",
                        url: `/activities/${activityIdForInvite}/invite`,
                        data: { recipientId: uid, message: inviteMessage },
                      })
                    }
                    className="qa-btn qa-btn-primary py-1 px-2.5 text-xs"
                  >
                    <Send className="w-3 h-3" /> Invite
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Plan an Activity & My Activities */}
        <div className="qa-card space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-rose-400" /> Plan an Activity (POST /activities)
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="qa-input" />
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className="qa-input" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="qa-input" />
          </div>
          <button
            type="button"
            disabled={!activeToken || createActivityMut.isPending}
            onClick={() => createActivityMut.mutate()}
            className="qa-btn qa-btn-primary w-full"
          >
            Create Activity
          </button>

          <div className="pt-2 border-t border-[#243047] space-y-1.5 max-h-48 overflow-y-auto">
            <div className="text-xs font-semibold text-gray-300">My Activities ({myActivities.length})</div>
            {myActivities.map((act, i) => {
              const aid = String(act.id || act._id || i);
              return (
                <div key={aid} className="flex items-center justify-between text-xs bg-[#0d1320] p-2 rounded border border-[#243047]">
                  <div>
                    <span className="font-semibold text-white">{String(act.title || "Activity")}</span>
                    <span className="text-[10px] text-gray-500 ml-2 font-mono">{aid}</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setActivityIdForInvite(aid)}
                      className="qa-btn qa-btn-secondary py-0.5 px-2 text-[11px]"
                    >
                      Use ID
                    </button>
                    <button
                      type="button"
                      onClick={() => request({ method: "DELETE", url: `/activities/${aid}` })}
                      className="qa-btn qa-btn-secondary py-0.5 px-2 text-[11px] text-rose-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Invitations Sent & Received */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="qa-card space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Invitations Sent ({sentInvites.length})</h3>
            <button type="button" onClick={() => sentInvitesQuery.refetch()} className="qa-btn qa-btn-secondary py-1 px-2 text-xs">
              Refresh
            </button>
          </div>
          {sentInvites.map((inv, i) => {
            const iid = String(inv.id || inv._id || i);
            return (
              <div key={iid} className="flex items-center justify-between text-xs bg-[#0d1320] p-2 rounded border border-[#243047]">
                <span>{String(inv.status || "pending")} • {iid}</span>
                <button
                  type="button"
                  onClick={() => respondInviteMut.mutate({ id: iid, action: "cancel" })}
                  className="qa-btn qa-btn-secondary py-0.5 px-2 text-[11px] text-rose-300"
                >
                  Cancel
                </button>
              </div>
            );
          })}
        </div>

        <div className="qa-card space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Invitations Received ({receivedInvites.length})</h3>
            <button type="button" onClick={() => receivedInvitesQuery.refetch()} className="qa-btn qa-btn-secondary py-1 px-2 text-xs">
              Refresh
            </button>
          </div>
          {receivedInvites.map((inv, i) => {
            const iid = String(inv.id || inv._id || i);
            return (
              <div key={iid} className="flex items-center justify-between text-xs bg-[#0d1320] p-2 rounded border border-[#243047]">
                <span>{String(inv.status || "pending")} • {iid}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => respondInviteMut.mutate({ id: iid, action: "accept" })}
                    className="qa-btn qa-btn-emerald py-0.5 px-2 text-[11px]"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => respondInviteMut.mutate({ id: iid, action: "decline" })}
                    className="qa-btn qa-btn-secondary py-0.5 px-2 text-[11px] text-rose-300"
                  >
                    <XCircle className="w-3 h-3" /> Decline
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
