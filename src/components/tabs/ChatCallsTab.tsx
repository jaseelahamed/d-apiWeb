"use client";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Phone, Video, Send, Flame, Coins, PhoneOff, Play } from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

export function ChatCallsTab() {
  const { request } = useApiClient();
  const {
    activeToken,
    selectedConversationId,
    setSelectedConversationId,
    lastSocketEvent,
  } = useAppStore();

  const [participantId, setParticipantId] = useState("");
  const [msgText, setMsgText] = useState("Hello!");
  const [mediaUrl, setMediaUrl] = useState("");
  const [companionId, setCompanionId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [pollingBilling, setPollingBilling] = useState(false);
  const [showRechargePopup, setShowRechargePopup] = useState(false);
  const [graceSeconds, setGraceSeconds] = useState(60);
  const [packageId, setPackageId] = useState("");
  const [customCoins, setCustomCoins] = useState("100");
  const [razorpayOrderId, setRazorpayOrderId] = useState("");

  const conversationsQuery = useQuery({
    queryKey: ["conversations", activeToken],
    queryFn: () =>
      request<{ data?: { conversations?: Array<Record<string, unknown>> } }>({
        url: "/conversations?q=",
      }),
    enabled: Boolean(activeToken),
  });

  const messagesQuery = useQuery({
    queryKey: ["messages", selectedConversationId, activeToken],
    queryFn: () =>
      request<{ data?: { messages?: Array<Record<string, unknown>> } }>({
        url: `/conversations/${selectedConversationId}/messages?page=1&limit=20`,
      }),
    enabled: Boolean(activeToken && selectedConversationId),
  });

  const billingQuery = useQuery({
    queryKey: ["billing-status", sessionId, activeToken],
    queryFn: () => request({ url: `/sessions/${sessionId}/billing-status` }),
    enabled: Boolean(activeToken && sessionId && pollingBilling),
    refetchInterval: 5000,
  });

  const historyQuery = useQuery({
    queryKey: ["sessions-history", activeToken],
    queryFn: () => request({ url: "/sessions/history" }),
    enabled: false,
  });

  // Listen to Socket.IO call_low_balance / call_recharge_required
  useEffect(() => {
    if (!lastSocketEvent) return;
    if (
      lastSocketEvent.event === "call_low_balance" ||
      lastSocketEvent.event === "call_recharge_required"
    ) {
      const payload = lastSocketEvent.payload as { graceSeconds?: number } | null;
      if (payload?.graceSeconds) setGraceSeconds(payload.graceSeconds);
      setShowRechargePopup(true);
    }
    if (lastSocketEvent.event === "call_resumed_after_recharge") {
      setShowRechargePopup(false);
    }
  }, [lastSocketEvent]);

  const conversations =
    (conversationsQuery.data?.data?.conversations as Array<Record<string, unknown>>) || [];
  const messages = (messagesQuery.data?.data?.messages as Array<Record<string, unknown>>) || [];

  return (
    <div className="space-y-4">
      {/* Mid-Call Coin Recharge Popup */}
      {showRechargePopup && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="qa-card max-w-md w-full space-y-3 border-amber-500/60">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <Coins className="w-4 h-4" /> Mid-Call Coin Recharge (Grace: {graceSeconds}s)
              </h3>
              <button
                type="button"
                onClick={() => setShowRechargePopup(false)}
                className="text-xs text-gray-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => request({ url: "/coin-packages" })}
                className="qa-btn qa-btn-secondary text-xs flex-1"
              >
                GET /coin-packages
              </button>
              <button
                type="button"
                onClick={() => request({ url: "/wallet/coin-config" })}
                className="qa-btn qa-btn-secondary text-xs flex-1"
              >
                GET /wallet/coin-config
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                placeholder="packageId (optional)"
                className="qa-input"
              />
              <input
                value={customCoins}
                onChange={(e) => setCustomCoins(e.target.value)}
                placeholder="customCoins"
                className="qa-input"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await request<{ data?: { order?: { id?: string } } }>({
                  method: "POST",
                  url: "/wallet/create-order",
                  data: packageId ? { packageId } : { customCoins: Number(customCoins) },
                });
                const oid = res?.data?.order?.id;
                if (oid) setRazorpayOrderId(oid);
              }}
              className="qa-btn qa-btn-primary w-full text-xs"
            >
              POST /wallet/create-order
            </button>
            <div className="flex gap-2">
              <input
                value={razorpayOrderId}
                onChange={(e) => setRazorpayOrderId(e.target.value)}
                placeholder="razorpay_order_id"
                className="qa-input"
              />
              <button
                type="button"
                onClick={() =>
                  request({
                    method: "POST",
                    url: "/wallet/verify-order",
                    data: {
                      razorpay_order_id: razorpayOrderId,
                      razorpay_payment_id: `pay_qa_${Date.now()}`,
                      razorpay_signature: "qa_sig",
                    },
                  })
                }
                className="qa-btn qa-btn-emerald shrink-0 text-xs"
              >
                Verify Order
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Conversations List */}
        <div className="qa-card space-y-3">
          <h2 className="text-sm font-bold text-white">Conversations</h2>
          <div className="flex gap-2">
            <input
              value={participantId}
              onChange={(e) => setParticipantId(e.target.value)}
              placeholder="Participant ID"
              className="qa-input"
            />
            <button
              type="button"
              disabled={!participantId}
              onClick={async () => {
                const res = await request<{ data?: { conversation?: { id?: string } } }>({
                  method: "POST",
                  url: "/conversations",
                  data: { participantId },
                });
                if (res?.data?.conversation?.id) setSelectedConversationId(res.data.conversation.id);
                conversationsQuery.refetch();
              }}
              className="qa-btn qa-btn-primary shrink-0 text-xs"
            >
              Create
            </button>
          </div>

          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {conversations.map((c, i) => {
              const cid = String(c.id || c._id || i);
              const partner = (c.partner as Record<string, unknown>) || {};
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setSelectedConversationId(cid)}
                  className={`w-full text-left rounded p-2 border text-xs ${
                    selectedConversationId === cid
                      ? "bg-rose-600/20 border-rose-500"
                      : "bg-[#0d1320] border-[#243047]"
                  }`}
                >
                  <div className="font-bold text-white">{String(partner.name || cid)}</div>
                  <div className="text-[11px] text-gray-400 truncate">
                    {String((c.lastMessage as Record<string, unknown>)?.text || "No messages")}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Messages */}
        <div className="xl:col-span-2 qa-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              Messages {selectedConversationId ? `(${selectedConversationId})` : ""}
            </h2>
            <button
              type="button"
              disabled={!selectedConversationId}
              onClick={() => messagesQuery.refetch()}
              className="qa-btn qa-btn-secondary py-1 px-2 text-xs"
            >
              Refresh
            </button>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto bg-[#080c14] p-2.5 rounded border border-[#1e293b]">
            {messages.map((m, i) => {
              const mid = String(m.id || m._id || i);
              return (
                <div key={mid} className="flex items-center justify-between text-xs bg-[#111827] p-2 rounded">
                  <div>
                    <span className="text-[10px] text-indigo-300 font-mono mr-2">[{String(m.type || "TEXT")}]</span>
                    <span className="text-gray-200">{String(m.text || m.mediaUrl || "")}</span>
                  </div>
                  {Boolean(m.isViewOnce) && (
                    <button
                      type="button"
                      onClick={() => request({ method: "POST", url: `/messages/${mid}/view-once` })}
                      className="qa-btn qa-btn-secondary py-0.5 px-2 text-[10px] text-amber-300"
                    >
                      <Flame className="w-3 h-3" /> Burn View-Once
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Message text" className="qa-input" />
            <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="Media URL (Audio/Image)" className="qa-input" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!selectedConversationId}
              onClick={async () => {
                await request({
                  method: "POST",
                  url: `/conversations/${selectedConversationId}/messages`,
                  data: { text: msgText, type: "TEXT" },
                });
                messagesQuery.refetch();
              }}
              className="qa-btn qa-btn-primary text-xs"
            >
              <Send className="w-3.5 h-3.5" /> Send TEXT
            </button>
            <button
              type="button"
              disabled={!selectedConversationId}
              onClick={() =>
                request({
                  method: "POST",
                  url: `/conversations/${selectedConversationId}/messages`,
                  data: { type: "AUDIO", mediaUrl: mediaUrl || "https://example.com/voice.mp3", audioDuration: 24 },
                })
              }
              className="qa-btn qa-btn-secondary text-xs"
            >
              Send AUDIO (24s)
            </button>
            <button
              type="button"
              disabled={!selectedConversationId}
              onClick={() =>
                request({
                  method: "POST",
                  url: `/conversations/${selectedConversationId}/messages`,
                  data: {
                    text: msgText,
                    type: "IMAGE",
                    mediaUrl: mediaUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600",
                    isViewOnce: true,
                  },
                })
              }
              className="qa-btn qa-btn-secondary text-xs"
            >
              Send View-Once IMAGE
            </button>
          </div>
        </div>
      </div>

      {/* Audio & Video Call Lifecycle */}
      <div className="qa-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white">Audio & Video Call Lifecycle</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowRechargePopup(true)}
              className="qa-btn qa-btn-secondary text-xs text-amber-300"
            >
              <Coins className="w-3.5 h-3.5" /> Test Recharge Popup
            </button>
            <button
              type="button"
              onClick={() => historyQuery.refetch()}
              className="qa-btn qa-btn-secondary text-xs"
            >
              GET /sessions/history
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <input
            value={companionId}
            onChange={(e) => setCompanionId(e.target.value)}
            placeholder="Companion / Executive User ID"
            className="qa-input"
          />
          <input
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            placeholder="Active Session ID"
            className="qa-input"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!companionId}
            onClick={async () => {
              const res = await request<{ data?: { session?: { id?: string } } }>({
                method: "POST",
                url: "/audio-calls",
                data: { companionId },
              });
              if (res?.data?.session?.id) setSessionId(res.data.session.id);
            }}
            className="qa-btn qa-btn-emerald text-xs"
          >
            <Phone className="w-3.5 h-3.5" /> POST /audio-calls
          </button>
          <button
            type="button"
            disabled={!companionId}
            onClick={async () => {
              const res = await request<{ data?: { session?: { id?: string } } }>({
                method: "POST",
                url: "/video-calls",
                data: { companionId },
              });
              if (res?.data?.session?.id) setSessionId(res.data.session.id);
            }}
            className="qa-btn qa-btn-primary text-xs"
          >
            <Video className="w-3.5 h-3.5" /> POST /video-calls
          </button>
          <button
            type="button"
            disabled={!sessionId}
            onClick={() => request({ method: "POST", url: `/sessions/${sessionId}/accept` })}
            className="qa-btn qa-btn-secondary text-xs"
          >
            Accept
          </button>
          <button
            type="button"
            disabled={!sessionId}
            onClick={() => request({ method: "POST", url: `/sessions/${sessionId}/reject` })}
            className="qa-btn qa-btn-secondary text-xs text-rose-300"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={!sessionId}
            onClick={() => request({ method: "POST", url: `/sessions/${sessionId}/cancel` })}
            className="qa-btn qa-btn-secondary text-xs text-amber-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!sessionId}
            onClick={() => request({ method: "POST", url: `/sessions/${sessionId}/signal/token` })}
            className="qa-btn qa-btn-secondary text-xs"
          >
            Signal Token
          </button>
          <button
            type="button"
            disabled={!sessionId}
            onClick={() => {
              request({ method: "POST", url: `/sessions/${sessionId}/start` });
              setPollingBilling(true);
            }}
            className="qa-btn qa-btn-emerald text-xs"
          >
            <Play className="w-3.5 h-3.5" /> Start & Poll Billing
          </button>
          <button
            type="button"
            disabled={!sessionId}
            onClick={() => {
              setPollingBilling(false);
              request({ method: "POST", url: `/sessions/${sessionId}/end` });
            }}
            className="qa-btn qa-btn-secondary text-xs text-rose-300"
          >
            <PhoneOff className="w-3.5 h-3.5" /> End Call
          </button>
        </div>

        {billingQuery.data !== undefined && <JsonView data={billingQuery.data} maxHeight="120px" />}
        {historyQuery.data !== undefined && <JsonView data={historyQuery.data} maxHeight="140px" />}
      </div>
    </div>
  );
}
