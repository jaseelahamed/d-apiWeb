"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bell,
  Camera,
  Check,
  CheckCheck,
  Coins,
  Compass,
  Eye,
  Flame,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Play,
  Plus,
  Search,
  Send,
  Sparkles,
  ThumbsUp,
  User,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

type ChatScreen = "list" | "chat" | "voice-call" | "video-call";

interface PartnerInfo {
  id: string;
  name: string;
  avatarUrl?: string;
  role?: string;
  isOnline?: boolean;
}

interface IncomingCallState {
  sessionId: string;
  serviceType: "AUDIO_CALL" | "VIDEO_CALL" | string;
  callerName?: string;
  ratePerMinute?: number;
}

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300";

function formatTime(iso?: unknown): string {
  if (!iso || typeof iso !== "string") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function ChatCallsTab() {
  const { request } = useApiClient();
  const {
    activeToken,
    activeUserId,
    selectedConversationId,
    setSelectedConversationId,
    setActiveTab,
    lastSocketEvent,
  } = useAppStore();

  const [screen, setScreen] = useState<ChatScreen>(
    selectedConversationId ? "chat" : "list"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChatInput, setShowNewChatInput] = useState(false);
  const [participantId, setParticipantId] = useState("");

  // Chat composer state
  const [msgText, setMsgText] = useState("");
  const [showMediaBar, setShowMediaBar] = useState(false);
  const [mediaUrl, setMediaUrl] = useState(
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600"
  );
  const [isViewOnce, setIsViewOnce] = useState(true);

  // Call & Billing state
  const [sessionId, setSessionId] = useState("");
  const [callStatus, setCallStatus] = useState<
    "IDLE" | "REQUESTED" | "ACCEPTED" | "STARTED" | "ENDED"
  >("IDLE");
  const [callRatePerMin, setCallRatePerMin] = useState<number>(20);
  const [callElapsedSec, setCallElapsedSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [pollingBilling, setPollingBilling] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallState | null>(
    null
  );
  const [showQaTools, setShowQaTools] = useState(false);

  // Coin Recharge popup state
  const [showRechargePopup, setShowRechargePopup] = useState(false);
  const [graceSeconds, setGraceSeconds] = useState(60);
  const [packageId, setPackageId] = useState("");
  const [customCoins, setCustomCoins] = useState("100");
  const [razorpayOrderId, setRazorpayOrderId] = useState("");
  const [viewOnceUrl, setViewOnceUrl] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-open Screen 2 (Chat) when selectedConversationId is set externally (e.g. Profile -> Message)
  useEffect(() => {
    if (selectedConversationId && screen === "list") {
      setScreen("chat");
    }
  }, [selectedConversationId, screen]);

  // Queries
  const walletQuery = useQuery({
    queryKey: ["chat-wallet", activeToken],
    queryFn: () =>
      request<{
        data?: {
          wallet?: {
            availableCoins?: number;
            availableBalance?: number;
            coinBalance?: number;
            bonusCoins?: number;
            lockedCoins?: number;
          };
        };
      }>({ url: "/wallet" }),
    enabled: Boolean(activeToken),
  });

  const activeExecsQuery = useQuery({
    queryKey: ["chat-active-execs", activeToken],
    queryFn: () =>
      request<{ data?: { executives?: Array<Record<string, unknown>> } }>({
        url: "/feed/active-executives?limit=20",
      }),
    enabled: Boolean(activeToken),
  });

  const conversationsQuery = useQuery({
    queryKey: ["conversations", searchQuery, activeToken],
    queryFn: () =>
      request<{ data?: { conversations?: Array<Record<string, unknown>> } }>({
        url: `/conversations?q=${encodeURIComponent(searchQuery)}`,
      }),
    enabled: Boolean(activeToken),
  });

  const conversationDetailQuery = useQuery({
    queryKey: ["conversation-detail", selectedConversationId, activeToken],
    queryFn: () =>
      request<{ data?: { partner?: PartnerInfo } }>({
        url: `/conversations/${selectedConversationId}`,
      }),
    enabled: Boolean(activeToken && selectedConversationId),
  });

  const messagesQuery = useQuery({
    queryKey: ["messages", selectedConversationId, activeToken],
    queryFn: () =>
      request<{ data?: { messages?: Array<Record<string, unknown>> } }>({
        url: `/conversations/${selectedConversationId}/messages?page=1&limit=50`,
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

  const wallet = walletQuery.data?.data?.wallet;
  const availableCoins =
    wallet?.availableCoins ??
    wallet?.availableBalance ??
    Math.max(
      0,
      (wallet?.coinBalance ?? 0) +
        (wallet?.bonusCoins ?? 0) -
        (wallet?.lockedCoins ?? 0)
    );

  const conversations = useMemo(
    () =>
      (conversationsQuery.data?.data?.conversations as Array<
        Record<string, unknown>
      >) || [],
    [conversationsQuery.data]
  );

  const execs =
    (activeExecsQuery.data?.data?.executives as Array<Record<string, unknown>>) ||
    [];

  const messages = useMemo(
    () =>
      (messagesQuery.data?.data?.messages as Array<Record<string, unknown>>) ||
      [],
    [messagesQuery.data]
  );

  const activePartner: PartnerInfo = useMemo(() => {
    const fromDetail = conversationDetailQuery.data?.data?.partner;
    if (fromDetail?.id) return fromDetail;
    const fromList = conversations.find(
      (c) => String(c.id || c._id) === selectedConversationId
    );
    const p = (fromList?.partner as PartnerInfo | undefined) || undefined;
    return p || { id: "", name: "Chat Partner", isOnline: false };
  }, [conversationDetailQuery.data, conversations, selectedConversationId]);

  const totalUnread = useMemo(
    () =>
      conversations.reduce(
        (acc, c) => acc + (Number(c.unreadCount || 0) || 0),
        0
      ),
    [conversations]
  );

  // Scroll to bottom when messages update
  useEffect(() => {
    if (screen === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, screen]);

  // Live call duration timer
  useEffect(() => {
    if (callStatus !== "STARTED") {
      setCallElapsedSec(0);
      return;
    }
    const timer = setInterval(() => {
      setCallElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callStatus]);

  // Listen to Socket.IO events
  useEffect(() => {
    if (!lastSocketEvent) return;
    const { event, payload } = lastSocketEvent;
    const data = (payload || {}) as Record<string, unknown>;

    if (event === "new_message") {
      messagesQuery.refetch();
      conversationsQuery.refetch();
    }
    if (event === "session_requested") {
      const sid = String(data.sessionId || data.id || "");
      if (sid) {
        setIncomingCall({
          sessionId: sid,
          serviceType: String(data.serviceType || "AUDIO_CALL"),
          ratePerMinute: Number(data.ratePerMinute || 20),
        });
      }
    }
    if (event === "session_accepted") {
      setCallStatus("ACCEPTED");
    }
    if (event === "session_started") {
      setCallStatus("STARTED");
      setPollingBilling(true);
    }
    if (
      event === "session_rejected" ||
      event === "session_cancelled" ||
      event === "session_ended"
    ) {
      setCallStatus("ENDED");
      setPollingBilling(false);
      setIncomingCall(null);
      walletQuery.refetch();
      if (screen === "voice-call" || screen === "video-call") {
        setScreen("chat");
      }
    }
    if (event === "call_low_balance" || event === "call_recharge_required") {
      if (data.graceSeconds) setGraceSeconds(Number(data.graceSeconds));
      setShowRechargePopup(true);
    }
    if (event === "call_resumed_after_recharge") {
      setShowRechargePopup(false);
      walletQuery.refetch();
    }
  }, [lastSocketEvent]); // eslint-disable-line react-hooks/exhaustive-deps

  // Helpers
  const openOrCreateChat = async (targetUserId: string) => {
    if (!targetUserId) return;
    const res = await request<{
      data?: { conversation?: { id?: string; _id?: string } };
    }>({
      method: "POST",
      url: "/conversations",
      data: { participantId: targetUserId },
    });
    const cid = res?.data?.conversation?.id || res?.data?.conversation?._id;
    if (cid) {
      setSelectedConversationId(cid);
      setScreen("chat");
      conversationsQuery.refetch();
    }
  };

  const handleStartCall = async (type: "AUDIO" | "VIDEO") => {
    setCallError(null);
    if (!activePartner.id) {
      setCallError("Select a conversation first.");
      return;
    }
    const endpoint = type === "VIDEO" ? "/video-calls" : "/audio-calls";
    const res = await request<{
      success?: boolean;
      message?: string;
      data?: { session?: { id?: string; sessionId?: string; ratePerMinute?: number } };
    }>({
      method: "POST",
      url: endpoint,
      data: { companionId: activePartner.id },
    });

    const sid =
      res?.data?.session?.id || res?.data?.session?.sessionId || "";
    if (!sid) {
      const msg = res?.message || "Unable to start call";
      setCallError(msg);
      if (msg.toLowerCase().includes("insufficient")) {
        setShowRechargePopup(true);
      }
      return;
    }

    setSessionId(sid);
    setCallRatePerMin(Number(res?.data?.session?.ratePerMinute || 20));
    setCallStatus("REQUESTED");
    setScreen(type === "VIDEO" ? "video-call" : "voice-call");
  };

  const handleEndOrCancelCall = async () => {
    if (!sessionId) {
      setScreen("chat");
      return;
    }
    const action = callStatus === "REQUESTED" ? "cancel" : "end";
    await request({ method: "POST", url: `/sessions/${sessionId}/${action}` });
    setPollingBilling(false);
    setCallStatus("ENDED");
    setScreen("chat");
    walletQuery.refetch();
  };

  const handleSendText = async () => {
    if (!selectedConversationId || !msgText.trim()) return;
    const textToSend = msgText.trim();
    setMsgText("");
    await request({
      method: "POST",
      url: `/conversations/${selectedConversationId}/messages`,
      data: { text: textToSend, type: "TEXT" },
    });
    messagesQuery.refetch();
    conversationsQuery.refetch();
    walletQuery.refetch();
  };

  const handleSendAudio = async () => {
    if (!selectedConversationId) return;
    await request({
      method: "POST",
      url: `/conversations/${selectedConversationId}/messages`,
      data: {
        type: "AUDIO",
        mediaUrl: "https://example.com/voice-note.mp3",
        audioDuration: 24,
      },
    });
    messagesQuery.refetch();
    conversationsQuery.refetch();
  };

  const handleSendImage = async () => {
    if (!selectedConversationId) return;
    await request({
      method: "POST",
      url: `/conversations/${selectedConversationId}/messages`,
      data: {
        text: msgText.trim() || "Photo",
        type: "IMAGE",
        mediaUrl:
          mediaUrl ||
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600",
        isViewOnce,
      },
    });
    setMsgText("");
    setShowMediaBar(false);
    messagesQuery.refetch();
    conversationsQuery.refetch();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Mid-Call / Low-Balance Coin Recharge Modal */}
      {showRechargePopup && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="qa-card max-w-md w-full space-y-3 border-amber-500/60">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <Coins className="w-4 h-4" /> Coin Recharge (Grace: {graceSeconds}s)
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
                  data: packageId
                    ? { packageId }
                    : { customCoins: Number(customCoins) },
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
                onClick={async () => {
                  await request({
                    method: "POST",
                    url: "/wallet/verify-order",
                    data: {
                      razorpay_order_id: razorpayOrderId,
                      razorpay_payment_id: `pay_qa_${Date.now()}`,
                      razorpay_signature: "qa_sig",
                    },
                  });
                  walletQuery.refetch();
                  setShowRechargePopup(false);
                }}
                className="qa-btn qa-btn-emerald shrink-0 text-xs"
              >
                Verify Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Prototype Shell (matches Figma Chat UI) */}
      <div className="w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden flex flex-col min-h-[680px] max-h-[760px]">
        {/* ================= SCREEN 1: ALL CHATS ================= */}
        {screen === "list" && (
          <>
            {/* Top Header */}
            <div className="px-4 pt-4 pb-3 bg-gradient-to-b from-pink-100/70 to-[#f8f4ff] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                  D
                </div>
                <span className="font-extrabold text-sm tracking-tight text-gray-900">
                  LOGO
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowRechargePopup(true)}
                className="flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-[11px] font-bold text-amber-800 shadow-sm hover:bg-amber-200"
              >
                <Coins className="w-3.5 h-3.5 text-amber-600" />
                <span>{availableCoins} Coins</span>
              </button>
            </div>

            {/* Messages Title + New Chat Toggle */}
            <div className="px-4 pb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-gray-900">
                  Messages
                </h2>
                {totalUnread > 0 && (
                  <span className="rounded-full bg-purple-100 text-purple-700 px-2 py-0.5 text-[10px] font-bold">
                    {totalUnread} new
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowNewChatInput((v) => !v)}
                className="rounded-full bg-purple-100 text-purple-700 p-1.5 hover:bg-purple-200"
                title="Start chat by User ID"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showNewChatInput && (
              <div className="px-4 pb-2 flex gap-1.5">
                <input
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  placeholder="Paste User / Executive ID"
                  className="flex-1 rounded-full border border-purple-200 bg-white px-3 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={!participantId}
                  onClick={() => openOrCreateChat(participantId)}
                  className="rounded-full bg-purple-600 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  Chat
                </button>
              </div>
            )}

            {/* Active Executives / Story Strip */}
            <div className="px-4 py-2 flex gap-3 overflow-x-auto">
              {execs.length === 0 ? (
                <span className="text-[11px] text-gray-400">
                  No active executives online
                </span>
              ) : (
                execs.map((ex, i) => {
                  const id = String(ex.id || ex._id || "");
                  const name = String(ex.name || "User").split(" ")[0];
                  const avatar = String(ex.avatarUrl || FALLBACK_AVATAR);
                  return (
                    <button
                      key={id || i}
                      type="button"
                      onClick={() => openOrCreateChat(id)}
                      className="flex flex-col items-center gap-1 shrink-0 group"
                    >
                      <div className="relative h-12 w-12 rounded-full p-[2px] bg-gradient-to-tr from-purple-600 to-pink-500">
                        <img
                          src={avatar}
                          alt={name}
                          className="h-full w-full rounded-full object-cover border-2 border-white"
                        />
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                      </div>
                      <span className="text-[10px] font-medium text-gray-700 max-w-[48px] truncate">
                        {name}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Search Bar */}
            <div className="px-4 py-2">
              <div className="flex items-center gap-2 rounded-full bg-white border border-purple-100 px-3 py-2 shadow-sm">
                <Search className="w-3.5 h-3.5 text-gray-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages, sparks, or audio..."
                  className="flex-1 bg-transparent text-xs text-gray-800 outline-none placeholder:text-gray-400"
                />
                <Mic className="w-3.5 h-3.5 text-gray-400" />
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto px-4 py-1 space-y-2">
              {conversations.length === 0 ? (
                <div className="text-center py-10 text-xs text-gray-400">
                  No conversations yet. Tap an active user above or click{" "}
                  <span className="font-semibold text-purple-600">Message</span>{" "}
                  on any profile!
                </div>
              ) : (
                conversations.map((c, i) => {
                  const cid = String(c.id || c._id || i);
                  const partner = (c.partner as PartnerInfo) || {
                    id: "",
                    name: "User",
                  };
                  const last = c.lastMessage as Record<string, unknown> | undefined;
                  const unread = Number(c.unreadCount || 0);
                  const lastType = String(last?.type || "TEXT");
                  let preview = String(last?.text || "Say hello!");
                  if (lastType === "AUDIO") {
                    preview = `Voice message (0:${String(last?.duration || 24).padStart(2, "0")})`;
                  } else if (lastType === "IMAGE") {
                    preview = "Photo shared";
                  }

                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        setSelectedConversationId(cid);
                        setScreen("chat");
                      }}
                      className="w-full flex items-center gap-3 rounded-2xl bg-white p-2.5 border border-purple-100/80 shadow-sm hover:border-purple-300 transition text-left"
                    >
                      <div className="relative shrink-0">
                        <img
                          src={partner.avatarUrl || FALLBACK_AVATAR}
                          alt={partner.name}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                        {partner.isOnline && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-gray-900 truncate">
                            {partner.name}
                          </span>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {formatTime(last?.createdAt || c.updatedAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-[11px] text-gray-500 truncate flex items-center gap-1">
                            {lastType === "AUDIO" && (
                              <Mic className="w-3 h-3 text-purple-500 shrink-0" />
                            )}
                            {lastType === "IMAGE" && (
                              <ImageIcon className="w-3 h-3 text-purple-500 shrink-0" />
                            )}
                            {preview}
                          </span>
                          {unread > 0 && (
                            <span className="h-4 min-w-[16px] px-1 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Bottom Mobile Navigation */}
            <div className="flex items-center justify-around border-t border-purple-100 bg-white px-2 py-2 text-[10px] font-semibold text-gray-500">
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="flex flex-col items-center gap-0.5 hover:text-purple-600"
              >
                <User className="w-4 h-4" /> Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("nearby")}
                className="flex flex-col items-center gap-0.5 hover:text-purple-600"
              >
                <Compass className="w-4 h-4" /> Nearby
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("feed")}
                className="flex flex-col items-center gap-0.5 hover:text-purple-600"
              >
                <Users className="w-4 h-4" /> People
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("notifications")}
                className="flex flex-col items-center gap-0.5 hover:text-purple-600"
              >
                <Bell className="w-4 h-4" /> Alerts
              </button>
              <button
                type="button"
                onClick={() => setScreen("list")}
                className="flex flex-col items-center gap-0.5 text-purple-600"
              >
                <MessageCircle className="w-4 h-4" /> Chats
              </button>
            </div>
          </>
        )}

        {/* ================= SCREEN 2: INDIVIDUAL CHAT ================= */}
        {screen === "chat" && (
          <>
            {/* Chat Header */}
            <div className="px-3 py-2.5 bg-white border-b border-purple-100 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setScreen("list")}
                  className="p-1.5 rounded-full hover:bg-purple-50 text-gray-700"
                  title="Back to All Chats"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <img
                  src={activePartner.avatarUrl || FALLBACK_AVATAR}
                  alt={activePartner.name}
                  className="h-9 w-9 rounded-full object-cover border border-purple-200"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-gray-900 truncate">
                    {activePartner.name}
                  </div>
                  <div className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        activePartner.isOnline ? "bg-emerald-500" : "bg-gray-400"
                      }`}
                    />
                    {activePartner.isOnline ? "Active now" : "Offline"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStartCall("VIDEO")}
                  className="h-8 w-8 rounded-full bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center hover:bg-purple-100"
                  title="Start Video Call"
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStartCall("AUDIO")}
                  className="h-8 w-8 rounded-full bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center hover:bg-purple-100"
                  title="Start Voice Call"
                >
                  <Phone className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sub-header Call Rate & Coins Strip */}
            <div className="px-3 py-1.5 bg-purple-50/80 border-b border-purple-100 flex items-center justify-between text-[10px]">
              <div className="flex items-center gap-1.5 text-purple-700 font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                {callStatus === "STARTED" ? (
                  <button
                    type="button"
                    onClick={() => setScreen("voice-call")}
                    className="underline"
                  >
                    Call: {formatDuration(callElapsedSec)} · {callRatePerMin}{" "}
                    coins/min
                  </button>
                ) : (
                  <span>{callRatePerMin} coins/min</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowRechargePopup(true)}
                className="flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 font-bold text-amber-800"
              >
                <Coins className="w-3 h-3 text-amber-600" />
                {availableCoins} Coins
              </button>
            </div>

            {/* Incoming Call Banner */}
            {incomingCall && (
              <div className="mx-3 mt-2 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-700 text-white p-2.5 flex items-center justify-between shadow-md">
                <div className="flex items-center gap-2">
                  <PhoneIncoming className="w-4 h-4 text-emerald-300 animate-pulse" />
                  <div className="text-[11px]">
                    <div className="font-bold">
                      Incoming{" "}
                      {incomingCall.serviceType === "VIDEO_CALL"
                        ? "Video"
                        : "Voice"}{" "}
                      Call
                    </div>
                    <div className="text-purple-200 text-[10px]">
                      {incomingCall.ratePerMinute || 20} coins/min
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await request({
                        method: "POST",
                        url: `/sessions/${incomingCall.sessionId}/accept`,
                      });
                      setSessionId(incomingCall.sessionId);
                      setCallStatus("ACCEPTED");
                      setIncomingCall(null);
                      setScreen(
                        incomingCall.serviceType === "VIDEO_CALL"
                          ? "video-call"
                          : "voice-call"
                      );
                    }}
                    className="rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-bold"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await request({
                        method: "POST",
                        url: `/sessions/${incomingCall.sessionId}/reject`,
                      });
                      setIncomingCall(null);
                    }}
                    className="rounded-full bg-rose-500 px-2.5 py-1 text-[10px] font-bold"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}

            {/* Call Error Alert */}
            {callError && (
              <div className="mx-3 mt-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-[11px] text-rose-700 flex items-center justify-between">
                <span>{callError}</span>
                <button
                  type="button"
                  onClick={() => setCallError(null)}
                  className="text-rose-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Scrollable Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-gradient-to-b from-pink-50/40 to-[#f8f4ff]">
              {messages.map((m, i) => {
                const mid = String(m.id || m._id || i);
                const isMine = String(m.senderId || "") === activeUserId;
                const type = String(m.type || "TEXT");
                const isVo = Boolean(m.isViewOnce);
                const isOpened = Boolean(m.isOpened);

                return (
                  <div
                    key={mid}
                    className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                        isMine
                          ? "bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white rounded-br-sm"
                          : "bg-white text-gray-800 border border-purple-100 rounded-bl-sm"
                      }`}
                    >
                      {type === "AUDIO" ? (
                        <div className="flex items-center gap-2">
                          <Play className="w-3.5 h-3.5" />
                          <div className="h-1.5 w-20 rounded-full bg-current opacity-40" />
                          <span className="text-[10px] font-mono">
                            0:{String(m.audioDuration || 24).padStart(2, "0")}
                          </span>
                        </div>
                      ) : type === "IMAGE" ? (
                        isVo ? (
                          isOpened ? (
                            <div className="flex items-center gap-1.5 italic opacity-80">
                              <Eye className="w-3.5 h-3.5" /> [1] Opened
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await request({
                                  method: "POST",
                                  url: `/messages/${mid}/view-once`,
                                });
                                messagesQuery.refetch();
                              }}
                              className="flex items-center gap-1.5 font-semibold underline"
                            >
                              <Flame className="w-3.5 h-3.5 text-amber-300" /> [1]
                              View-Once Photo (Tap to Open)
                            </button>
                          )
                        ) : (
                          <div className="space-y-1">
                            {Boolean(m.mediaUrl || m.imageUrl) && (
                              <img
                                src={String(m.mediaUrl || m.imageUrl)}
                                alt="Shared"
                                className="rounded-xl max-h-44 object-cover"
                              />
                            )}
                            {Boolean(m.text) && <p>{String(m.text)}</p>}
                          </div>
                        )
                      ) : (
                        <p className="leading-relaxed">{String(m.text || "")}</p>
                      )}

                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${
                          isMine ? "text-purple-100" : "text-gray-400"
                        }`}
                      >
                        <span>{formatTime(m.createdAt)}</span>
                        {isMine &&
                          (m.isRead ? (
                            <CheckCheck className="w-3 h-3" />
                          ) : (
                            <Check className="w-3 h-3" />
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Optional Photo / View-Once Bar */}
            {showMediaBar && (
              <div className="px-3 py-2 bg-white border-t border-purple-100 space-y-1.5">
                <div className="flex gap-1.5">
                  <input
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="Image URL"
                    className="flex-1 rounded-lg border border-purple-200 px-2.5 py-1 text-[11px] outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSendImage}
                    className="rounded-lg bg-purple-600 text-white px-3 py-1 text-[11px] font-semibold"
                  >
                    Send Photo
                  </button>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-gray-600">
                  <input
                    type="checkbox"
                    checked={isViewOnce}
                    onChange={(e) => setIsViewOnce(e.target.checked)}
                  />
                  Send as View-Once photo
                </label>
              </div>
            )}

            {/* Chat Composer */}
            <div className="p-2.5 bg-white border-t border-purple-100 flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1.5 rounded-full bg-[#f8f4ff] border border-purple-200 px-3 py-1.5">
                <input
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendText();
                  }}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent text-xs text-gray-900 outline-none placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => setShowMediaBar((v) => !v)}
                  className="text-gray-500 hover:text-purple-600"
                  title="Attach Photo / View-Once"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {msgText.trim() ? (
                <button
                  type="button"
                  onClick={handleSendText}
                  className="h-9 w-9 rounded-full bg-purple-600 text-white flex items-center justify-center shadow hover:bg-purple-700"
                  title="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendAudio}
                  className="h-9 w-9 rounded-full bg-purple-600 text-white flex items-center justify-center shadow hover:bg-purple-700"
                  title="Send Voice Note (24s)"
                >
                  <Mic className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        )}

        {/* ================= SCREEN 3: VOICE CALL ================= */}
        {screen === "voice-call" && (
          <div className="flex-1 flex flex-col justify-between bg-gradient-to-b from-[#2b1055] via-[#1c0b3b] to-[#0f0624] text-white p-5 relative overflow-hidden">
            {/* Top Pill */}
            <div className="flex flex-col items-center gap-2 pt-2 z-10">
              <button
                type="button"
                onClick={() => setShowRechargePopup(true)}
                className="flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold"
              >
                <Coins className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {availableCoins} Coins · {callRatePerMin}/min
                </span>
              </button>
              <div className="text-[11px] tracking-widest uppercase text-purple-200 font-semibold mt-1">
                {callStatus === "STARTED"
                  ? `CONNECTED · ${formatDuration(callElapsedSec)}`
                  : callStatus === "ACCEPTED"
                  ? "CONNECTING..."
                  : "CALLING ..."}
              </div>
              <h2 className="text-xl font-extrabold">{activePartner.name}</h2>
            </div>

            {/* Center Pulsing Avatar */}
            <div className="flex items-center justify-center my-auto z-10">
              <div className="relative flex items-center justify-center">
                <div className="absolute h-52 w-52 rounded-full border border-purple-400/25 animate-ping" />
                <div className="absolute h-44 w-44 rounded-full bg-purple-500/20 blur-md" />
                <img
                  src={activePartner.avatarUrl || FALLBACK_AVATAR}
                  alt={activePartner.name}
                  className="h-32 w-32 rounded-full object-cover border-4 border-purple-300/60 shadow-2xl relative z-10"
                />
              </div>
            </div>

            {/* Bottom Call Controls */}
            <div className="flex items-center justify-center gap-4 pb-3 z-10">
              <button
                type="button"
                onClick={() => setIsSpeakerOn((v) => !v)}
                className={`h-12 w-12 rounded-full flex items-center justify-center border ${
                  isSpeakerOn
                    ? "bg-white/25 border-white/40"
                    : "bg-white/10 border-white/15"
                }`}
                title="Speaker"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((v) => !v)}
                className={`h-12 w-12 rounded-full flex items-center justify-center border ${
                  isMuted
                    ? "bg-rose-500/40 border-rose-400"
                    : "bg-white/10 border-white/15"
                }`}
                title="Mute"
              >
                {isMuted ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setScreen("video-call")}
                className="h-12 w-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center"
                title="Switch to Video"
              >
                <Video className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleEndOrCancelCall}
                className="h-12 w-12 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center shadow-lg"
                title="End Call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* ================= SCREEN 4: VIDEO CALL ================= */}
        {screen === "video-call" && (
          <div className="flex-1 flex flex-col justify-between bg-black text-white p-5 relative overflow-hidden">
            {/* Simulated Full-Screen Remote Video */}
            <img
              src={activePartner.avatarUrl || FALLBACK_AVATAR}
              alt={activePartner.name}
              className="absolute inset-0 h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/75" />

            {/* Top Pill */}
            <div className="flex flex-col items-center gap-1.5 pt-2 z-10">
              <button
                type="button"
                onClick={() => setShowRechargePopup(true)}
                className="flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/25 px-3 py-1 text-[11px] font-semibold"
              >
                <Coins className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {availableCoins} Coins · {callRatePerMin}/min
                </span>
              </button>
              <div className="text-[11px] tracking-widest uppercase text-gray-200 font-semibold">
                {callStatus === "STARTED"
                  ? `LIVE · ${formatDuration(callElapsedSec)}`
                  : callStatus === "ACCEPTED"
                  ? "CONNECTING..."
                  : "CALLING ..."}
              </div>
              <h2 className="text-xl font-extrabold drop-shadow">
                {activePartner.name}
              </h2>
            </div>

            {/* Middle Area: Left Reactions + Right PiP Self Preview */}
            <div className="flex items-end justify-between my-auto pt-36 z-10">
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="h-9 w-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-rose-400"
                >
                  <Heart className="w-4 h-4 fill-current" />
                </button>
                <button
                  type="button"
                  className="h-9 w-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-purple-300"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="h-9 w-9 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center text-amber-300"
                >
                  <ThumbsUp className="w-4 h-4" />
                </button>
              </div>

              {/* PiP Self View */}
              <div className="h-32 w-24 rounded-2xl border-2 border-white/50 bg-gray-900 overflow-hidden shadow-xl flex items-center justify-center">
                {isCameraOn ? (
                  <div className="text-[10px] text-gray-300 text-center px-2">
                    Your Camera
                  </div>
                ) : (
                  <VideoOff className="w-5 h-5 text-gray-500" />
                )}
              </div>
            </div>

            {/* Bottom Call Controls */}
            <div className="flex items-center justify-center gap-4 pb-3 z-10">
              <button
                type="button"
                onClick={() => setIsSpeakerOn((v) => !v)}
                className="h-12 w-12 rounded-full bg-black/50 backdrop-blur-md border border-white/20 flex items-center justify-center"
                title="Speaker"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((v) => !v)}
                className={`h-12 w-12 rounded-full backdrop-blur-md border flex items-center justify-center ${
                  isMuted
                    ? "bg-rose-500/60 border-rose-300"
                    : "bg-black/50 border-white/20"
                }`}
                title="Mute"
              >
                {isMuted ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsCameraOn((v) => !v)}
                className={`h-12 w-12 rounded-full backdrop-blur-md border flex items-center justify-center ${
                  !isCameraOn
                    ? "bg-rose-500/60 border-rose-300"
                    : "bg-black/50 border-white/20"
                }`}
                title="Toggle Camera"
              >
                {isCameraOn ? (
                  <Video className="w-5 h-5" />
                ) : (
                  <VideoOff className="w-5 h-5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleEndOrCancelCall}
                className="h-12 w-12 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center shadow-lg"
                title="End Call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible QA Call Lifecycle Controls (for 2-role testing) */}
      <div className="w-full max-w-[420px]">
        <button
          type="button"
          onClick={() => setShowQaTools((v) => !v)}
          className="w-full text-center text-[11px] text-gray-400 hover:text-white py-1"
        >
          {showQaTools ? "Hide" : "Show"} QA Call &amp; Billing Controls
        </button>

        {showQaTools && (
          <div className="qa-card space-y-2.5 mt-1">
            <input
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="Active Session ID"
              className="qa-input"
            />
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={!sessionId}
                onClick={() =>
                  request({ method: "POST", url: `/sessions/${sessionId}/accept` })
                }
                className="qa-btn qa-btn-secondary text-[11px]"
              >
                Accept
              </button>
              <button
                type="button"
                disabled={!sessionId}
                onClick={() =>
                  request({ method: "POST", url: `/sessions/${sessionId}/reject` })
                }
                className="qa-btn qa-btn-secondary text-[11px] text-rose-300"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={!sessionId}
                onClick={() =>
                  request({
                    method: "POST",
                    url: `/sessions/${sessionId}/signal/token`,
                  })
                }
                className="qa-btn qa-btn-secondary text-[11px]"
              >
                Signal Token
              </button>
              <button
                type="button"
                disabled={!sessionId}
                onClick={() => {
                  request({ method: "POST", url: `/sessions/${sessionId}/start` });
                  setCallStatus("STARTED");
                  setPollingBilling(true);
                }}
                className="qa-btn qa-btn-emerald text-[11px]"
              >
                <Play className="w-3 h-3" /> Start &amp; Poll Billing
              </button>
              <button
                type="button"
                onClick={() => historyQuery.refetch()}
                className="qa-btn qa-btn-secondary text-[11px]"
              >
                History
              </button>
            </div>
            {billingQuery.data !== undefined && (
              <JsonView data={billingQuery.data} maxHeight="100px" />
            )}
            {historyQuery.data !== undefined && (
              <JsonView data={historyQuery.data} maxHeight="120px" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
