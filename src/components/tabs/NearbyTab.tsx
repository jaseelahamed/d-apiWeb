"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Radar,
  CalendarPlus,
  Send,
  CheckCircle2,
  XCircle,
  MessageCircle,
  MapPin,
  User,
  Compass,
  Users,
  Bell,
} from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";

interface ConnectedModalData {
  conversationId: string;
  connectedUser?: {
    name?: string;
    avatarUrl?: string;
    sharedInterests?: string[];
    distanceText?: string;
  };
  icebreakers?: string[];
}

export function NearbyTab() {
  const { request } = useApiClient();
  const { activeToken, setActiveTab, setSelectedConversationId, lastSocketEvent } = useAppStore();
  const [receivedPopup, setReceivedPopup] = useState<{
    invitationId: string;
    senderName?: string;
    distanceText?: string;
    message?: string;
  } | null>(null);

  const [mainTab, setMainTab] = useState<"nearby" | "my_events">("nearby");
  const [inviteTab, setInviteTab] = useState<"received" | "sent">("received");
  const [showPlanForm, setShowPlanForm] = useState(false);

  const [category, setCategory] = useState("Coffee");
  const [description, setDescription] = useState("I'm planning to go out for a coffee. Interested connections come with me.");
  const [locationName, setLocationName] = useState("Kochi LuLu Mall");
  const [city, setCity] = useState("Kochi");
  const [visibility, setVisibility] = useState<"everyone" | "women" | "men">("everyone");
  const [radiusKm, setRadiusKm] = useState(3);
  const [notifyNearby, setNotifyNearby] = useState(true);
  const [connectedModal, setConnectedModal] = useState<ConnectedModalData | null>(null);

  const radarQuery = useQuery({
    queryKey: ["radar", activeToken],
    queryFn: () =>
      request<{ data?: { matches?: Array<Record<string, unknown>>; users?: Array<Record<string, unknown>> } }>({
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
          category,
          description,
          locationName,
          city,
          latitude: 10.8505,
          longitude: 76.2711,
          visibility,
          visibilityRadiusKm: radiusKm,
          notifyNearby,
        },
      }),
    onSuccess: () => {
      setShowPlanForm(false);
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

  const radarUsers =
    (radarQuery.data?.data?.matches as Array<Record<string, unknown>>) ||
    (radarQuery.data?.data?.users as Array<Record<string, unknown>>) ||
    [];
  const nearbyActivities =
    (nearbyActivitiesQuery.data?.data?.activities as Array<Record<string, unknown>>) || [];
  const myActivities =
    (myActivitiesQuery.data?.data?.activities as Array<Record<string, unknown>>) || [];
  const sentInvites =
    (sentInvitesQuery.data?.data?.invitations as Array<Record<string, unknown>>) || [];
  const receivedInvites =
    (receivedInvitesQuery.data?.data?.invitations as Array<Record<string, unknown>>) || [];

  useEffect(() => {
    if (!lastSocketEvent) return;
    if (lastSocketEvent.event === "activity_invitation_received") {
      const p = lastSocketEvent.payload as {
        invitationId?: string;
        sender?: { name?: string; distanceText?: string };
        message?: string;
      } | null;
      if (p?.invitationId) {
        setReceivedPopup({
          invitationId: p.invitationId,
          senderName: p.sender?.name,
          distanceText: p.sender?.distanceText,
          message: p.message,
        });
      }
      receivedInvitesQuery.refetch();
    }
    if (lastSocketEvent.event === "activity_invitation_accepted") {
      const p = lastSocketEvent.payload as ConnectedModalData | null;
      if (p?.conversationId) setConnectedModal(p);
      sentInvitesQuery.refetch();
      myActivitiesQuery.refetch();
    }
    if (lastSocketEvent.event === "nearby_activity_created") {
      nearbyActivitiesQuery.refetch();
    }
  }, [lastSocketEvent]);

  return (
    <div className="flex justify-center">
      {receivedPopup && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center space-y-3 shadow-2xl text-gray-900">
            <h3 className="text-base font-bold text-gray-900">
              {receivedPopup.senderName || "Someone"} sent you an invite!
            </h3>
            {receivedPopup.distanceText && (
              <p className="text-[11px] text-emerald-600 font-semibold">{receivedPopup.distanceText} • Active Now</p>
            )}
            {receivedPopup.message && (
              <p className="text-xs text-gray-600 bg-purple-50 rounded-xl p-2.5">&ldquo;{receivedPopup.message}&rdquo;</p>
            )}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  respondInviteMut.mutate({ id: receivedPopup.invitationId, action: "accept" });
                  setReceivedPopup(null);
                }}
                className="flex-1 rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
              >
                ♥ Accept
              </button>
              <button
                type="button"
                onClick={() => {
                  respondInviteMut.mutate({ id: receivedPopup.invitationId, action: "decline" });
                  setReceivedPopup(null);
                }}
                className="flex-1 rounded-full bg-rose-50 text-rose-600 py-2 text-xs font-bold"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
      {connectedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center space-y-3 shadow-2xl text-gray-900">
            <span className="inline-block rounded-full bg-purple-100 text-purple-700 px-3 py-0.5 text-[10px] font-bold">
              ♥ Invitation Accepted
            </span>
            <h3 className="text-base font-bold text-gray-900">
              You &amp; {connectedModal.connectedUser?.name || "Partner"} are connected!
            </h3>
            {connectedModal.connectedUser?.distanceText && (
              <p className="text-[11px] text-emerald-600 font-semibold">
                {connectedModal.connectedUser.distanceText} • Active Now
              </p>
            )}
            {connectedModal.connectedUser?.sharedInterests && (
              <div className="flex flex-wrap justify-center gap-1">
                {connectedModal.connectedUser.sharedInterests.map((s) => (
                  <span key={s} className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] text-purple-700">
                    {s}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedConversationId(connectedModal.conversationId);
                  setConnectedModal(null);
                  setActiveTab("chat");
                }}
                className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> Start Chatting →
              </button>
              <button
                type="button"
                onClick={() => setConnectedModal(null)}
                className="text-xs text-gray-500 font-semibold py-1"
              >
                Keep Browsing Nearby
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-purple-100">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
              D
            </div>
            <span className="font-bold text-sm text-gray-900">Nearby</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setMainTab("my_events");
              setShowPlanForm((v) => !v);
            }}
            className="rounded-full bg-purple-600 text-white px-3 py-1 text-[11px] font-semibold flex items-center gap-1"
          >
            <CalendarPlus className="w-3.5 h-3.5" /> Plan
          </button>
        </div>

        {/* Nearby / My Events Switcher */}
        <div className="p-3 bg-white border-b border-purple-100">
          <div className="flex rounded-full bg-purple-50 p-1 border border-purple-100">
            <button
              type="button"
              onClick={() => setMainTab("nearby")}
              className={`flex-1 rounded-full py-1.5 text-xs font-bold transition ${mainTab === "nearby" ? "bg-purple-600 text-white" : "text-gray-600"
                }`}
            >
              Nearby ({nearbyActivities.length})
            </button>
            <button
              type="button"
              onClick={() => setMainTab("my_events")}
              className={`flex-1 rounded-full py-1.5 text-xs font-bold transition ${mainTab === "my_events" ? "bg-purple-600 text-white" : "text-gray-600"
                }`}
            >
              My Events ({myActivities.length})
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 space-y-3">
          {mainTab === "nearby" && (
            <>
              {/* Nearby Events */}
              {nearbyActivities.map((act, i) => {
                const aid = String(act.id || act._id || i);
                const creator = (act.creator as Record<string, unknown>) || {};
                return (
                  <div key={aid} className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-gray-900">{String(creator.name || "Nearby User")}</div>
                        <div className="text-[10px] text-gray-500">{String(creator.subtitle || act.distanceText || "")}</div>
                      </div>
                      <span className="rounded-full bg-purple-100 text-purple-700 px-2 py-0.5 text-[10px] font-bold">
                        {String(act.category || "Activity")}
                      </span>
                    </div>
                    <p className="text-xs text-gray-700">{String(act.description || act.title || "")}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-gray-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-purple-600" /> {String(act.locationName || act.city || "")}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await request({
                            method: "POST",
                            url: `/activities/${aid}/invite`,
                            data: { message: "Would love to join!" },
                          });
                          sentInvitesQuery.refetch();
                          nearbyActivitiesQuery.refetch();
                        }}
                        className="rounded-full bg-purple-600 text-white px-3 py-1 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" /> Send Invitation
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Radar People */}
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                    <Radar className="w-4 h-4 text-purple-600" /> Radar People ({radarUsers.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => radarQuery.refetch()}
                    className="text-[11px] text-purple-600 font-semibold"
                  >
                    Scan
                  </button>
                </div>
                <div className="space-y-1.5">
                  {radarUsers.slice(0, 6).map((u, idx) => {
                    const uid = String(u.userId || u.id || u._id || idx);
                    return (
                      <div key={uid} className="flex items-center justify-between rounded-xl bg-purple-50/50 px-2.5 py-2">
                        <div>
                          <div className="text-xs font-bold text-gray-900">{String(u.name || "User")}</div>
                          <div className="text-[10px] text-gray-500">
                            {String(u.distanceText || "")} • {String(u.role || "")}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={myActivities.length === 0}
                          onClick={async () => {
                            const aid = String(myActivities[0]?.id || myActivities[0]?._id || "");
                            if (!aid) return;
                            await request({
                              method: "POST",
                              url: `/activities/${aid}/invite`,
                              data: { recipientId: uid, message: "Hey! Would love to join." },
                            });
                            sentInvitesQuery.refetch();
                            radarQuery.refetch();
                          }}
                          className="rounded-full bg-purple-600 text-white px-3 py-1 text-[10px] font-semibold disabled:opacity-40"
                          title={myActivities.length === 0 ? "Create an activity in My Events first" : "Invite to your latest activity"}
                        >
                          {u.hasPendingInvite ? "Invited" : "Invite"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {mainTab === "my_events" && (
            <>
              {showPlanForm && (
                <div className="rounded-2xl bg-white border border-purple-200 p-3 space-y-2.5 shadow-sm">
                  <div className="text-xs font-bold text-gray-900">Plan an Activity</div>
                  <div className="flex flex-wrap gap-1.5">
                    {["Coffee", "Dinner", "Movie", "Walk"].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold border ${category === c
                          ? "bg-purple-600 border-purple-600 text-white"
                          : "bg-purple-50 border-purple-200 text-purple-700"
                          }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-purple-200 p-2 text-xs text-gray-800 outline-none"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      placeholder="Place"
                      className="rounded-lg border border-purple-200 px-2.5 py-1 text-xs"
                    />
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="rounded-lg border border-purple-200 px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    {[
                      { id: "everyone", label: "All" },
                      { id: "women", label: "Female" },
                      { id: "men", label: "Men" },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVisibility(v.id as typeof visibility)}
                        className={`flex-1 rounded-full py-1 text-[11px] font-semibold border ${visibility === v.id
                          ? "bg-purple-600 border-purple-600 text-white"
                          : "bg-purple-50 border-purple-200 text-purple-700"
                          }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-700">
                    <span>Radius: {radiusKm} km</span>
                    <input
                      type="range"
                      min={1}
                      max={25}
                      value={radiusKm}
                      onChange={(e) => setRadiusKm(Number(e.target.value))}
                      className="w-36 accent-purple-600"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-gray-700">
                    <input
                      type="checkbox"
                      checked={notifyNearby}
                      onChange={(e) => setNotifyNearby(e.target.checked)}
                    />
                    Notify Nearby Connections
                  </label>
                  <button
                    type="button"
                    disabled={!activeToken || createActivityMut.isPending}
                    onClick={() => createActivityMut.mutate()}
                    className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
                  >
                    {createActivityMut.isPending ? "Posting..." : "Post Plan & Notify →"}
                  </button>
                </div>
              )}

              {/* My Live Events */}
              {myActivities.map((act, i) => {
                const aid = String(act.id || act._id || i);
                const joined = (act.joinedPersons as Array<Record<string, unknown>>) || [];
                return (
                  <div key={aid} className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-purple-100 text-purple-700 px-2.5 py-0.5 text-[10px] font-bold">
                        {String(act.category || "Event")}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await request({ method: "POST", url: `/activities/${aid}/close` });
                          myActivitiesQuery.refetch();
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Close Event
                      </button>
                    </div>
                    <p className="text-xs text-gray-700">{String(act.description || act.title || "")}</p>
                    {joined.length > 0 && (
                      <div className="pt-1 border-t border-purple-50 space-y-1.5">
                        <div className="text-[11px] font-bold text-gray-800">Joined Persons ({joined.length})</div>
                        {joined.map((p, j) => (
                          <div key={j} className="flex items-center justify-between text-xs">
                            <span>{String(p.name || "Guest")}</span>
                            {Boolean(p.conversationId) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedConversationId(String(p.conversationId));
                                  setActiveTab("chat");
                                }}
                                className="rounded-full bg-purple-100 text-purple-700 px-2.5 py-0.5 text-[10px] font-semibold"
                              >
                                Message
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Invitations Received / Sent */}
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5 shadow-sm">
                <div className="flex border-b border-purple-100 pb-1.5 gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteTab("received")}
                    className={`flex-1 text-xs font-bold pb-1 ${inviteTab === "received" ? "text-purple-700 border-b-2 border-purple-600" : "text-gray-400"
                      }`}
                  >
                    Invitation Received ({receivedInvites.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteTab("sent")}
                    className={`flex-1 text-xs font-bold pb-1 ${inviteTab === "sent" ? "text-purple-700 border-b-2 border-purple-600" : "text-gray-400"
                      }`}
                  >
                    Invitation Sent ({sentInvites.length})
                  </button>
                </div>

                {inviteTab === "received" &&
                  receivedInvites.map((inv, i) => {
                    const iid = String(inv.id || inv._id || i);
                    const other = (inv.otherUser as Record<string, unknown>) || {};
                    return (
                      <div key={iid} className="rounded-xl bg-purple-50/50 p-2.5 space-y-2">
                        <div className="text-xs font-bold text-gray-900">
                          {String(other.name || "User")} • {String(other.distanceText || inv.status || "")}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => respondInviteMut.mutate({ id: iid, action: "accept" })}
                            className="flex-1 rounded-full bg-purple-600 text-white py-1 text-[11px] font-semibold flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => respondInviteMut.mutate({ id: iid, action: "decline" })}
                            className="flex-1 rounded-full border border-purple-200 bg-white text-gray-700 py-1 text-[11px] font-semibold flex items-center justify-center gap-1"
                          >
                            <XCircle className="w-3 h-3 text-rose-500" /> Decline
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {inviteTab === "sent" &&
                  sentInvites.map((inv, i) => {
                    const iid = String(inv.id || inv._id || i);
                    const other = (inv.otherUser as Record<string, unknown>) || {};
                    return (
                      <div key={iid} className="rounded-xl bg-purple-50/50 p-2.5 space-y-2">
                        <div className="text-xs font-bold text-gray-900">
                          {String(other.name || "User")} • {String(inv.status || "pending")}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await request({ method: "DELETE", url: `/activities/invitations/${iid}` });
                            sentInvitesQuery.refetch();
                          }}
                          className="w-full rounded-full bg-rose-50 text-rose-600 py-1 text-[11px] font-semibold"
                        >
                          Withdraw Invitation
                        </button>
                      </div>
                    );
                  })}
              </div>
            </>
          )}
        </div>

        {/* Mobile Bottom Prototype Footer */}
        <div className="flex items-center justify-around border-t border-purple-100 bg-white px-2 py-2 text-[10px] font-semibold text-gray-500">
          <button type="button" onClick={() => setActiveTab("profile")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
            <User className="w-4 h-4" /> Profile
          </button>
          <button type="button" onClick={() => setActiveTab("nearby")} className="flex flex-col items-center gap-0.5 text-purple-600">
            <Compass className="w-4 h-4" /> Nearby
          </button>
          <button type="button" onClick={() => setActiveTab("feed")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
            <Users className="w-4 h-4" /> People
          </button>
          <button type="button" onClick={() => setActiveTab("notifications")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
            <Bell className="w-4 h-4" /> Alerts
          </button>
          <button type="button" onClick={() => setActiveTab("chat")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
            <MessageCircle className="w-4 h-4" /> Chats
          </button>
        </div>
      </div>
    </div>
  );
}
