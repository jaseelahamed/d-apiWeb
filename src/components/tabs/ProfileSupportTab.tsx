"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  User,
  Shield,
  HelpCircle,
  Bell,
  Gift,
  Settings,
  ChevronRight,
  ArrowLeft,
  Compass,
  Users,
  MessageCircle,
  CheckCircle2,
  Wallet,
  Landmark,
  Receipt,
} from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";
import { openRazorpayCheckout } from "@/lib/razorpay";

type ProfileSubView =
  | "home"
  | "personal"
  | "security"
  | "scratch"
  | "support"
  | "settings"
  | "bank"
  | "transactions"
  | "add_fund"
  | "terms"
  | "privacy_policy"
  | "pause"
  | "blocked"
  | "delete_account";

const PRIVACY_TOGGLES = [
  "twoFactorEnabled",
  "biometricLockEnabled",
  "loginAlertsEnabled",
  "incognitoMode",
  "showLocation",
  "showAge",
  "showGender",
  "showOrientation",
  "showOnlineStatus",
  "showReadReceipts",
  "discoverableOnRadar",
  "screenshotProtection",
] as const;

const APP_SETTINGS_TOGGLES = [
  "pushNotificationsEnabled",
  "emailNotificationsEnabled",
  "soundEffectsEnabled",
  "matchAlertsEnabled",
  "messageAlertsEnabled",
  "callAlertsEnabled",
] as const;

export function ProfileSupportTab() {
  const { request } = useApiClient();
  const { activeToken, setActiveTab } = useAppStore();
  const [subView, setSubView] = useState<ProfileSubView>("home");
  const [personalTab, setPersonalTab] = useState<"about" | "subscribe" | "posts">("about");

  const [aboutMe, setAboutMe] = useState("Looking to connect with someone genuine.");
  const [newPostText, setNewPostText] = useState("New post from profile!");
  const [newPostType, setNewPostType] = useState<"photo" | "video">("photo");
  const [newPostUrl, setNewPostUrl] = useState("");
  const [newPostPrice, setNewPostPrice] = useState("199");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedWhatBringsYou, setSelectedWhatBringsYou] = useState<string[]>([]);
  const [privacy, setPrivacy] = useState<Record<string, boolean>>({});
  const [appSettings, setAppSettings] = useState<Record<string, unknown>>({
    preferredLanguage: "en",
  });
  const [ticketTopic, setTicketTopic] = useState("general");
  const [ticketSubject, setTicketSubject] = useState("QA Test Ticket");
  const [ticketMessage, setTicketMessage] = useState("Testing support flow");
  const [ticketId, setTicketId] = useState("");
  const [ticketMessages, setTicketMessages] = useState<
    Array<{ _id?: string; senderType?: string; text?: string }>
  >([]);
  const [replyText, setReplyText] = useState("Follow-up message");
  const [bankHolder, setBankHolder] = useState("Ayesha Khan");
  const [bankName, setBankName] = useState("HDFC Bank");
  const [accountNumber, setAccountNumber] = useState("123456789012");
  const [confirmAccountNumber, setConfirmAccountNumber] = useState("123456789012");
  const [ifscCode, setIfscCode] = useState("HDFC0001234");
  const [accountType, setAccountType] = useState<"savings" | "current">("savings");
  const [isPrimaryBank, setIsPrimaryBank] = useState(true);
  const [fundAmount, setFundAmount] = useState("5000");
  const [payMethod, setPayMethod] = useState<"upi" | "bank">("upi");
  const [fundOrderId, setFundOrderId] = useState("");
  const [activeScratchCard, setActiveScratchCard] = useState<Record<string, unknown> | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [pauseReason, setPauseReason] = useState("Taking a break");
  const [deleteReason, setDeleteReason] = useState("Found a partner");
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const meQuery = useQuery({
    queryKey: ["profile-me", activeToken],
    queryFn: async () => {
      const res = await request<{ data?: Record<string, unknown> }>({ url: "/profile/me" });
      const p = (res?.data?.profile || res?.data || {}) as Record<string, unknown>;
      if (typeof p.aboutMe === "string") setAboutMe(p.aboutMe);
      if (Array.isArray(p.interests)) setSelectedInterests(p.interests as string[]);
      if (Array.isArray(p.whatBringsYou)) setSelectedWhatBringsYou(p.whatBringsYou as string[]);
      return res;
    },
    enabled: Boolean(activeToken),
  });

  const optionsQuery = useQuery({
    queryKey: ["onboarding-options"],
    queryFn: () =>
      request<{ data?: { interests?: string[]; whatBringsYou?: string[] } }>({
        url: "/profile/onboarding-options",
      }),
    enabled: Boolean(activeToken && subView === "personal"),
  });

  const myPostsQuery = useQuery({
    queryKey: ["my-posts", personalTab, activeToken],
    queryFn: () =>
      request<{ data?: { posts?: Array<Record<string, unknown>> } }>({
        url: `/profiles/me/posts?exclusiveOnly=${personalTab === "subscribe"}&page=1&limit=20`,
      }),
    enabled: Boolean(activeToken && subView === "personal" && personalTab !== "about"),
  });

  const exclusivePricingQuery = useQuery({
    queryKey: ["exclusive-pricing", activeToken],
    queryFn: () =>
      request<{
        data?: {
          exclusiveImageSharePercent?: number;
          exclusiveVideoSharePercent?: number;
          exclusiveImagePriceInr?: number;
        };
      }>({ url: "/feed/exclusive-pricing" }),
    enabled: Boolean(activeToken && subView === "personal" && personalTab === "subscribe"),
  });

  const walletQuery = useQuery({
    queryKey: ["profile-wallet", activeToken],
    queryFn: () => request<{ data?: { wallet?: { availableCoins?: number } } }>({ url: "/wallet" }),
    enabled: Boolean(activeToken),
  });

  const scratchQuery = useQuery({
    queryKey: ["scratch-cards", activeToken],
    queryFn: () =>
      request<{
        data?: {
          scratchCards?: Array<Record<string, unknown>>;
          cards?: Array<Record<string, unknown>>;
          unscratchedCount?: number;
        };
      }>({
        url: "/scratch-cards",
      }),
    enabled: Boolean(activeToken && subView === "scratch"),
  });

  const settingsQuery = useQuery({
    queryKey: ["profile-settings", activeToken],
    queryFn: async () => {
      const res = await request<{ data?: Record<string, unknown> }>({ url: "/security/privacy" });
      if (res?.data) setAppSettings(res.data);
      return res;
    },
    enabled: Boolean(activeToken && subView === "settings"),
  });

  const termsQuery = useQuery({
    queryKey: ["legal-terms"],
    queryFn: () =>
      request<{ data?: { title?: string; intro?: string; lastUpdated?: string; sections?: Array<{ title?: string; body?: string }> } }>({
        url: "/legal/terms",
      }),
    enabled: subView === "terms",
  });

  const legalPrivacyQuery = useQuery({
    queryKey: ["legal-privacy"],
    queryFn: () =>
      request<{ data?: { title?: string; intro?: string; lastUpdated?: string; sections?: Array<{ title?: string; body?: string }> } }>({
        url: "/legal/privacy",
      }),
    enabled: subView === "privacy_policy",
  });

  const blocksQuery = useQuery({
    queryKey: ["blocked-users", activeToken],
    queryFn: () =>
      request<{ data?: { blocks?: Array<Record<string, unknown>> } }>({ url: "/blocks" }),
    enabled: Boolean(activeToken && subView === "blocked"),
  });

  const privacyQuery = useQuery({
    queryKey: ["security-privacy", activeToken],
    queryFn: async () => {
      const res = await request<{ data?: { privacy?: Record<string, boolean> } }>({
        url: "/security/privacy",
      });
      if (res?.data?.privacy) setPrivacy(res.data.privacy);
      return res;
    },
    enabled: Boolean(activeToken && subView === "security"),
  });

  const topicsQuery = useQuery({
    queryKey: ["support-topics"],
    queryFn: () => request({ url: "/support/topics?q=&topic=" }),
    enabled: false,
  });

  const ticketsQuery = useQuery({
    queryKey: ["support-tickets", activeToken],
    queryFn: () => request({ url: "/support/tickets" }),
    enabled: false,
  });

  const bankAccountsQuery = useQuery({
    queryKey: ["bank-accounts", activeToken],
    queryFn: () =>
      request<{ data?: { bankAccounts?: Array<Record<string, unknown>> } }>({ url: "/bank-accounts" }),
    enabled: Boolean(activeToken && subView === "bank"),
  });

  const transactionsQuery = useQuery({
    queryKey: ["wallet-transactions", activeToken],
    queryFn: () => request({ url: "/wallet/transactions" }),
    enabled: Boolean(activeToken && subView === "transactions"),
  });

  const meData = (meQuery.data?.data?.profile || meQuery.data?.data || {}) as Record<string, unknown>;
  const userObj = (meQuery.data?.data?.user || {}) as Record<string, unknown>;
  const unreadNotifs = Number(meQuery.data?.data?.unreadNotificationsCount ?? 0);
  const unscratchedCards = Number(meQuery.data?.data?.unscratchedScratchCardsCount ?? 0);
  const availableCoins = walletQuery.data?.data?.wallet?.availableCoins ?? 0;
  const userRole = String(userObj.role || meData.role || "customer");
  const userGender = String(meData.gender || "");
  const isScratchEligible =
    userRole === "customer" && (userGender === "Female" || userGender === "Woman");

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-purple-100">
          <div className="flex items-center gap-2">
            {subView !== "home" && (
              <button
                type="button"
                onClick={() => setSubView("home")}
                className="rounded-full p-1 hover:bg-purple-50 text-gray-700"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="font-bold text-sm text-gray-900 capitalize">
              {subView === "home" ? "Profile" : subView.replace("-", " ")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => meQuery.refetch()}
            className="rounded-full bg-purple-100 text-purple-700 px-2.5 py-1 text-[10px] font-semibold"
          >
            Refresh
          </button>
        </div>

        {/* Body */}
        <div className="p-3 space-y-3">
          {subView === "home" && (
            <>
              {/* User Card */}
              <div className="rounded-2xl bg-white border border-purple-100 p-3 flex items-center gap-3 shadow-sm">
                <div className="h-12 w-12 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                  {String(userObj.name || meData.name || "U").slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-gray-900 flex items-center gap-1 truncate">
                    {String(userObj.name || meData.name || "Guest User")}
                    <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  </div>
                  <div className="text-[11px] text-gray-500 truncate">
                    {String(userObj.email || meData.email || "")}
                  </div>
                </div>
              </div>

              {/* Wallet Card */}
              <div className="rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 text-white p-4 shadow-md space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-purple-200">Wallet Balance</div>
                    <div className="text-xl font-bold flex items-center gap-1.5">
                      <Wallet className="w-4 h-4" /> {availableCoins} Coins
                    </div>
                  </div>
                  {/* I'm looking for (Editable from onboarding-options) */}
                  <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                    <div className="text-xs font-bold text-gray-800">I&apos;m looking for</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(optionsQuery.data?.data?.whatBringsYou || selectedWhatBringsYou).map((item) => {
                        const active = selectedWhatBringsYou.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setSelectedWhatBringsYou([item])}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${active
                              ? "bg-purple-600 border-purple-600 text-white"
                              : "bg-purple-50 border-purple-200 text-purple-800"
                              }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSubView("add_fund")}
                      className="rounded-full bg-white text-purple-700 px-3 py-1 text-[11px] font-bold"
                    >
                      Add Fund
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubView("transactions")}
                      className="rounded-full bg-white/20 hover:bg-white/30 px-3 py-1 text-[11px] font-semibold"
                    >
                      Transactions
                    </button>
                  </div>
                </div>
              </div>

              {/* Menu List */}
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                {[
                  { id: "personal", label: "Personal Information", icon: User, dot: false },
                  { id: "bank", label: "Bank Accounts", icon: Landmark, dot: false },
                  { id: "transactions", label: "All Transactions", icon: Receipt, dot: false },
                  { id: "security", label: "Security & Privacy", icon: Shield, dot: false },
                  { id: "notifications", label: "Notifications", icon: Bell, dot: unreadNotifs > 0 },
                  ...(isScratchEligible
                    ? [{ id: "scratch", label: "Scratch Cards", icon: Gift, dot: unscratchedCards > 0 }]
                    : []),
                  { id: "support", label: "Help & Support", icon: HelpCircle, dot: false },
                  { id: "settings", label: "Settings", icon: Settings, dot: false },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id === "notifications") setActiveTab("notifications");
                        else setSubView(item.id as ProfileSubView);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-3 text-left hover:bg-purple-50/50"
                    >
                      <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-800">
                        <Icon className="w-4 h-4 text-purple-600" />
                        <span>{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.dot && <span className="h-2 w-2 rounded-full bg-purple-600" />}
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {subView === "personal" && (
            <div className="space-y-3">
              {/* Profile Header Card */}
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  {meData.avatarUrl ? (
                    <img
                      src={String(meData.avatarUrl)}
                      alt="Avatar"
                      className="h-14 w-14 rounded-full object-cover border-2 border-purple-500"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-base">
                      {String(userObj.name || meData.name || "U").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="flex gap-4 text-center">
                    <div>
                      <div className="text-sm font-bold text-gray-900">
                        {Array.isArray(meData.photos) ? meData.photos.length : 0}
                      </div>
                      <div className="text-[10px] text-gray-500">Photos</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-900">{String(meData.followersCount ?? 0)}</div>
                      <div className="text-[10px] text-gray-500">Followers</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-900">{String(meData.followingCount ?? 0)}</div>
                      <div className="text-[10px] text-gray-500">Following</div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900">
                    {String(userObj.name || meData.name || "User")}
                    {meData.calculatedAge ? ` • ${String(meData.calculatedAge)}` : ""}
                  </div>
                  {Boolean(meData.city) && <div className="text-[11px] text-gray-500">{String(meData.city)}</div>}
                  {Boolean(meData.aboutMe) && (
                    <p className="text-xs text-gray-700 mt-1">{String(meData.aboutMe)}</p>
                  )}
                </div>
                {/* I'm looking for (Editable from onboarding-options) */}
                <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                  <div className="text-xs font-bold text-gray-800">I&apos;m looking for</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(optionsQuery.data?.data?.whatBringsYou || selectedWhatBringsYou).map((item) => {
                      const active = selectedWhatBringsYou.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setSelectedWhatBringsYou([item])}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${active
                            ? "bg-purple-600 border-purple-600 text-white"
                            : "bg-purple-50 border-purple-200 text-purple-800"
                            }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (meQuery.data?.data?.shareUrl) {
                      navigator.clipboard?.writeText(String(meQuery.data.data.shareUrl));
                    }
                  }}
                  className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
                >
                  Share Profile
                </button>
              </div>

              {/* Passions & Sparks (Editable from onboarding-options) */}
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                <div className="text-xs font-bold text-gray-800">Passions &amp; Sparks</div>
                <div className="flex flex-wrap gap-1.5">
                  {(optionsQuery.data?.data?.interests || selectedInterests).map((item) => {
                    const active = selectedInterests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setSelectedInterests((prev) =>
                            prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                          )
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium border transition ${active
                          ? "bg-purple-600 border-purple-600 text-white"
                          : "bg-purple-50 border-purple-200 text-purple-700"
                          }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* About / Subscribe / Posts Tabs */}
              <div className="flex gap-1.5 bg-white rounded-2xl p-1 border border-purple-100">
                {(
                  [
                    { id: "about", label: "About" },
                    { id: "subscribe", label: "Subscribe (Exclusive)" },
                    { id: "posts", label: "Posts" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPersonalTab(t.id)}
                    className={`flex-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${personalTab === t.id ? "bg-purple-600 text-white" : "text-gray-600 hover:bg-purple-50"
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {personalTab === "about" && (
                <>
                  {/* 6-Photo Grid (always visible with + upload & delete) */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {Array.from({ length: 6 }).map((_, idx) => {
                      const photos = Array.isArray(meData.photos) ? (meData.photos as string[]) : [];
                      const url = photos[idx];
                      return (
                        <div
                          key={idx}
                          className="relative h-24 rounded-xl border-2 border-dashed border-purple-200 bg-white overflow-hidden flex items-center justify-center"
                        >
                          {url ? (
                            <>
                              <img src={url} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                              <button
                                type="button"
                                onClick={async () => {
                                  await request({ method: "DELETE", url: `/profile/photos/${idx}` });
                                  meQuery.refetch();
                                }}
                                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 text-white text-[10px] flex items-center justify-center"
                                title="Delete photo"
                              >
                                ×
                              </button>
                            </>
                          ) : (
                            <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-purple-50">
                              <span className="h-6 w-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold">
                                +
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const fd = new FormData();
                                  fd.append("image", f);
                                  const up = await request<{ url?: string; data?: { url?: string; imageUrl?: string } }>({
                                    method: "POST",
                                    url: "/auth/upload-avatar",
                                    data: fd,
                                  });
                                  const photoUrl = up?.data?.imageUrl || up?.data?.url || up?.url;
                                  if (photoUrl) {
                                    await request({ method: "POST", url: "/profile/photos", data: { photoUrl } });
                                    meQuery.refetch();
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Editable About Me */}
                  <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2">
                    <div className="text-xs font-bold text-gray-800">About {String(userObj.name || "Me")}</div>
                    <textarea
                      value={aboutMe}
                      onChange={(e) => setAboutMe(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-purple-200 p-2 text-xs text-gray-800 outline-none"
                    />
                    {/* I'm looking for (Editable from onboarding-options) */}
                    <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                      <div className="text-xs font-bold text-gray-800">I&apos;m looking for</div>
                      <div className="flex flex-wrap gap-1.5">
                        {(optionsQuery.data?.data?.whatBringsYou || selectedWhatBringsYou).map((item) => {
                          const active = selectedWhatBringsYou.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setSelectedWhatBringsYou([item])}
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${active
                                ? "bg-purple-600 border-purple-600 text-white"
                                : "bg-purple-50 border-purple-200 text-purple-800"
                                }`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!activeToken}
                      onClick={async () => {
                        await request({
                          method: "PUT",
                          url: "/profile/me",
                          data: {
                            aboutMe,
                            interests: selectedInterests,
                            whatBringsYou: selectedWhatBringsYou,
                          },
                        });
                        meQuery.refetch();
                      }}
                      className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
                    >
                      Save Changes (PUT /profile/me)
                    </button>
                  </div>

                  {/* About Me Details Chips */}
                  {Boolean(meData.details) && (
                    <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                      <div className="text-xs font-bold text-gray-800">About me</div>
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] text-gray-600">
                        {Object.entries((meData.details as Record<string, unknown>) || {}).map(([k, v]) =>
                          v ? (
                            <div key={k} className="rounded-lg bg-purple-50/50 px-2 py-1 capitalize">
                              <span className="font-semibold text-gray-800">{k}:</span> {String(v)}
                            </div>
                          ) : null
                        )}
                      </div>
                    </div>
                  )}

                  {/* I'm looking for (Editable from onboarding-options) */}
                  <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                    <div className="text-xs font-bold text-gray-800">I&apos;m looking for</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(optionsQuery.data?.data?.whatBringsYou || selectedWhatBringsYou).map((item) => {
                        const active = selectedWhatBringsYou.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setSelectedWhatBringsYou([item])}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${active
                              ? "bg-purple-600 border-purple-600 text-white"
                              : "bg-purple-50 border-purple-200 text-purple-800"
                              }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => myPostsQuery.refetch()}
                    className="w-full rounded-full border border-purple-300 bg-white text-purple-700 py-1.5 text-xs font-semibold"
                  >
                    Refresh Posts
                  </button>
                </>
              )}

              {personalTab !== "about" && (
                <div className="space-y-2.5">
                  {/* Create Post right inside Profile */}
                  <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-gray-800">
                        + Create {personalTab === "subscribe" ? "Exclusive" : "Public"} Post
                      </div>
                      <label className="cursor-pointer rounded-full bg-purple-100 text-purple-700 px-2.5 py-0.5 text-[10px] font-semibold hover:bg-purple-200">
                        {uploadingMedia ? "Uploading..." : "Upload Image / Video"}
                        <input
                          type="file"
                          accept="image/*,video/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingMedia(true);
                            try {
                              const isVid = f.type.startsWith("video/");
                              setNewPostType(isVid ? "video" : "photo");
                              const fd = new FormData();
                              fd.append(isVid ? "video" : "image", f);
                              const res = await request<{ data?: { url?: string; imageUrl?: string; videoUrl?: string } }>({
                                method: "POST",
                                url: isVid ? "/media/upload-video?folder=posts" : "/media/upload-image?folder=posts",
                                data: fd,
                              });
                              const url = res?.data?.url || res?.data?.imageUrl || res?.data?.videoUrl;
                              if (url) setNewPostUrl(url);
                            } finally {
                              setUploadingMedia(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <input
                      value={newPostText}
                      onChange={(e) => setNewPostText(e.target.value)}
                      placeholder="Write a caption..."
                      className="w-full rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs text-gray-800 outline-none"
                    />
                    <label className="block cursor-pointer rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/40 p-3 text-center hover:bg-purple-50">
                      {newPostUrl ? (
                        newPostType === "video" ? (
                          <video src={newPostUrl} controls className="mx-auto max-h-40 rounded-lg" />
                        ) : (
                          <img src={newPostUrl} alt="Preview" className="mx-auto max-h-40 rounded-lg object-cover" />
                        )
                      ) : (
                        <div className="text-xs font-semibold text-purple-700 py-2">
                          {uploadingMedia ? "Uploading..." : "Tap to upload image or video"}
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setUploadingMedia(true);
                          try {
                            const isVid = f.type.startsWith("video/");
                            setNewPostType(isVid ? "video" : "photo");
                            const fd = new FormData();
                            fd.append(isVid ? "video" : "image", f);
                            const res = await request<{ data?: { url?: string; imageUrl?: string; videoUrl?: string } }>({
                              method: "POST",
                              url: isVid ? "/media/upload-video?folder=posts" : "/media/upload-image?folder=posts",
                              data: fd,
                            });
                            const url = res?.data?.url || res?.data?.imageUrl || res?.data?.videoUrl;
                            if (url) setNewPostUrl(url);
                          } finally {
                            setUploadingMedia(false);
                          }
                        }}
                      />
                    </label>
                    <div className="flex gap-1.5">
                      {personalTab === "subscribe" && (
                        <input
                          value={newPostPrice}
                          onChange={(e) => setNewPostPrice(e.target.value)}
                          placeholder="₹ Price"
                          className="w-20 rounded-lg border border-purple-200 px-2 py-1 text-xs text-gray-800 outline-none"
                        />
                      )}
                      <button
                        type="button"
                        disabled={!activeToken || !newPostUrl || uploadingMedia}
                        onClick={async () => {
                          const isExcl = personalTab === "subscribe";
                          await request({
                            method: "POST",
                            url: "/posts",
                            data: {
                              text: newPostText,
                              contentType: newPostType,
                              ...(newPostType === "video" ? { videoUrl: newPostUrl } : { mediaUrl: newPostUrl }),
                              isExclusive: isExcl,
                              unlockPrice: isExcl ? Number(newPostPrice) : 0,
                              screenshotRestricted: isExcl,
                            },
                          });
                          setNewPostUrl("");
                          myPostsQuery.refetch();
                        }}
                        className="flex-1 rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold disabled:opacity-40"
                      >
                        Publish {personalTab === "subscribe" ? "Exclusive" : "Public"} Post
                      </button>
                    </div>

                    {personalTab === "subscribe" && (
                      <div className="space-y-2 pt-1">
                        <div className="flex gap-1.5">
                          {["99", "199", "299", "499"].map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setNewPostPrice(amt)}
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${newPostPrice === amt
                                ? "bg-purple-600 border-purple-600 text-white"
                                : "bg-purple-50 border-purple-200 text-purple-700"
                                }`}
                            >
                              ₹{amt}
                            </button>
                          ))}
                        </div>
                        {(() => {
                          const share = exclusivePricingQuery.data?.data?.exclusiveImageSharePercent ?? 70;
                          const fee = 100 - share;
                          const earn = Math.round((Number(newPostPrice || 0) * share) / 100);
                          return (
                            <div className="rounded-xl bg-purple-50/70 border border-purple-100 p-2.5 text-[11px] space-y-1">
                              <div className="font-bold text-gray-800">Earnings Breakdown</div>
                              <div className="flex justify-between text-gray-600">
                                <span>Platform Fee (App)</span>
                                <span className="font-semibold">{fee}%</span>
                              </div>
                              <div className="flex justify-between text-emerald-700">
                                <span>Your Earnings (Creator)</span>
                                <span className="font-bold">{share}% (₹{earn})</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                  {((myPostsQuery.data?.data?.posts as Array<Record<string, unknown>>) || []).length === 0 ? (
                    <div className="rounded-2xl bg-white border border-purple-100 p-4 text-center text-xs text-gray-500">
                      No {personalTab === "subscribe" ? "exclusive" : "public"} posts yet. Create one in Home Feed!
                    </div>
                  ) : (
                    ((myPostsQuery.data?.data?.posts as Array<Record<string, unknown>>) || []).map((p, i) => (
                      <div key={String(p.id || p._id || i)} className="rounded-2xl bg-white border border-purple-100 overflow-hidden">
                        {Boolean(p.mediaUrl || p.previewImageUrl) && (
                          <img
                            src={String(p.mediaUrl || p.previewImageUrl)}
                            alt="Post"
                            className="w-full h-44 object-cover"
                          />
                        )}
                        <div className="p-2.5 flex items-center justify-between text-xs text-gray-700">
                          <span>{String(p.text || "")}</span>
                          {Boolean(p.isExclusive) && (
                            <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">
                              ₹{String(p.unlockPrice || 199)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {subView === "add_fund" && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5">
                <div className="text-xs font-bold text-gray-800">Enter Amount</div>
                <input
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  placeholder="₹ Amount"
                  className="w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 py-2 text-sm font-bold text-gray-900"
                />
                <div className="flex gap-1.5">
                  {["1000", "2500", "5000", "10000"].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setFundAmount(amt)}
                      className={`flex-1 rounded-full py-1 text-[10px] font-semibold border ${
                        fundAmount === amt
                          ? "bg-purple-600 border-purple-600 text-white"
                          : "bg-purple-50 border-purple-200 text-purple-700"
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2">
                <div className="text-xs font-bold text-gray-800">Select Payment Method</div>
                <button
                  type="button"
                  onClick={() => setPayMethod("upi")}
                  className={`w-full text-left rounded-xl border p-2.5 text-xs ${
                    payMethod === "upi" ? "border-purple-600 bg-purple-50" : "border-purple-100"
                  }`}
                >
                  <div className="font-bold text-gray-900">UPI Transfer</div>
                  <div className="text-[10px] text-gray-500">Instant</div>
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("bank")}
                  className={`w-full text-left rounded-xl border p-2.5 text-xs ${
                    payMethod === "bank" ? "border-purple-600 bg-purple-50" : "border-purple-100"
                  }`}
                >
                  <div className="font-bold text-gray-900">Bank Account</div>
                  <div className="text-[10px] text-gray-500">1–2 business days</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSubView("bank")}
                  className="text-[11px] font-semibold text-purple-600 hover:underline"
                >
                  + Add New Bank Account
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const res = await request<{
                    data?: { keyId?: string; orderId?: string; amount?: number; currency?: string };
                  }>({
                    method: "POST",
                    url: "/wallet/create-order",
                    data: { customCoins: Number(fundAmount) },
                  });
                  const d = res?.data;
                  if (d?.keyId && d?.orderId && d?.amount) {
                    setFundOrderId(d.orderId);
                    openRazorpayCheckout(
                      {
                        keyId: d.keyId,
                        orderId: d.orderId,
                        amount: d.amount,
                        currency: d.currency || "INR",
                        description: `Buy ${fundAmount} Coins`,
                      },
                      async (rzpRes) => {
                        await request({
                          method: "POST",
                          url: "/wallet/verify-order",
                          data: rzpRes,
                        });
                        setFundOrderId("");
                        walletQuery.refetch();
                      }
                    );
                  }
                }}
                className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
              >
                Confirm &amp; Pay with Razorpay →
              </button>

              {fundOrderId && (
                <button
                  type="button"
                  onClick={async () => {
                    await request({
                      method: "POST",
                      url: "/payments/razorpay/verify",
                      data: {
                        razorpay_order_id: fundOrderId,
                        razorpay_payment_id: `pay_qa_${Date.now()}`,
                        razorpay_signature: "qa_sig",
                      },
                    });
                    setFundOrderId("");
                    walletQuery.refetch();
                  }}
                  className="w-full rounded-full bg-emerald-600 text-white py-2 text-xs font-bold"
                >
                  Verify Payment ({fundOrderId})
                </button>
              )}
            </div>
          )}

          {subView === "bank" && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2">
                <div className="text-xs font-bold text-gray-800">Add New Bank Account</div>
                <input value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} placeholder="Account Holder Name" className="w-full rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs" />
                <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank Name" className="w-full rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs" />
                <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Account Number" className="w-full rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs" />
                <input value={confirmAccountNumber} onChange={(e) => setConfirmAccountNumber(e.target.value)} placeholder="Confirm Account Number" className="w-full rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs" />
                <div className="flex gap-1.5">
                  <input value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} placeholder="IFSC Code" className="flex-1 rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs" />
                  <button
                    type="button"
                    onClick={() => request({ url: `/bank-accounts/verify-ifsc/${ifscCode}` })}
                    className="rounded-lg bg-purple-100 text-purple-700 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    Verify
                  </button>
                </div>
                <div className="flex gap-1.5">
                  {(["savings", "current"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setAccountType(t)}
                      className={`flex-1 rounded-full py-1 text-[11px] font-semibold capitalize border ${
                        accountType === t
                          ? "bg-purple-600 border-purple-600 text-white"
                          : "bg-purple-50 border-purple-200 text-purple-700"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-gray-700">
                  <input type="checkbox" checked={isPrimaryBank} onChange={(e) => setIsPrimaryBank(e.target.checked)} />
                  Set as default payout method
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    await request({
                      method: "POST",
                      url: "/bank-accounts",
                      data: {
                        accountHolderName: bankHolder,
                        bankName,
                        accountNumber,
                        confirmAccountNumber,
                        ifscCode,
                        accountType,
                        isPrimary: isPrimaryBank,
                      },
                    });
                    bankAccountsQuery.refetch();
                  }}
                  className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
                >
                  Save Bank Account →
                </button>
              </div>
              {((bankAccountsQuery.data?.data?.bankAccounts as Array<Record<string, unknown>>) || []).map((b, i) => {
                const bid = String(b.id || b._id || i);
                return (
                  <div key={bid} className="rounded-2xl bg-white border border-purple-100 p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-gray-900">{String(b.bankName || "Bank")}</div>
                      <div className="text-[11px] text-gray-500">{String(b.accountNumber || "")}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await request({ method: "DELETE", url: `/bank-accounts/${bid}` });
                        bankAccountsQuery.refetch();
                      }}
                      className="text-rose-600 font-semibold text-[11px]"
                    >
                      Delete
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {subView === "transactions" && (
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <button type="button" onClick={() => transactionsQuery.refetch()} className="flex-1 rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold">
                  INR Transactions
                </button>
                <button type="button" onClick={() => request({ url: "/wallet/coin-transactions" })} className="flex-1 rounded-full border border-purple-200 bg-white text-purple-700 py-1.5 text-xs font-semibold">
                  Coin Transactions
                </button>
              </div>
              {transactionsQuery.data !== undefined && <JsonView data={transactionsQuery.data} maxHeight="260px" />}
            </div>
          )}

          {subView === "scratch" && (
            <div className="space-y-3">
              {/* Total Rewards Banner */}
              <div className="rounded-2xl bg-white border border-purple-200 p-4 flex items-center justify-between shadow-sm">
                <div>
                  <div className="text-xl font-bold text-gray-900">{availableCoins} Coins</div>
                  <div className="text-[11px] text-gray-500">
                    Total rewards • {scratchQuery.data?.data?.unscratchedCount ?? 0} unscratched
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => scratchQuery.refetch()}
                  className="rounded-full bg-purple-100 text-purple-700 px-3 py-1 text-[11px] font-semibold"
                >
                  Reload
                </button>
              </div>

              <div className="text-xs font-bold text-gray-800">Your rewards</div>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  (scratchQuery.data?.data?.scratchCards as Array<Record<string, unknown>>) ||
                  (scratchQuery.data?.data?.cards as Array<Record<string, unknown>>) ||
                  []
                ).map((c, i) => {
                  const cid = String(c.id || c._id || i);
                  const isScratched = c.status === "scratched";
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => !isScratched && setActiveScratchCard(c)}
                      className={`rounded-2xl p-3 text-left transition border shadow-sm min-h-[110px] flex flex-col justify-between ${
                        isScratched
                          ? "bg-white border-purple-100 text-gray-900"
                          : i % 2 === 0
                          ? "bg-blue-600 border-blue-500 text-white"
                          : "bg-amber-500 border-amber-400 text-white"
                      }`}
                    >
                      <div className="flex justify-end">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                            isScratched ? "bg-purple-100 text-purple-700" : "bg-emerald-500 text-white"
                          }`}
                        >
                          {isScratched ? "Claimed" : "New"}
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-bold">
                          {isScratched ? `${String(c.rewardCoins ?? 0)} Coins` : "Tap to Scratch"}
                        </div>
                        <div className={`text-[10px] ${isScratched ? "text-gray-500" : "text-white/80"}`}>
                          {String(c.title || "Bonus Reward")}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Scratch Card Popup */}
              {activeScratchCard && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                  <div className="w-full max-w-xs rounded-3xl bg-white p-5 text-center space-y-3 shadow-2xl text-gray-900">
                    <div className="mx-auto h-10 w-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                      <Gift className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-gray-900">You&apos;ve Earned a Scratch Card!</h3>
                    <p className="text-[11px] text-gray-500">
                      Congratulations! You unlocked a new reward card. Scratch it now to reveal your prize.
                    </p>
                    <div className="mx-auto h-28 w-28 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
                      {String(activeScratchCard.title || "Bonus Card")}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const cid = String(activeScratchCard.id || activeScratchCard._id || "");
                        await request({ method: "POST", url: `/scratch-cards/${cid}/scratch` });
                        setActiveScratchCard(null);
                        scratchQuery.refetch();
                        walletQuery.refetch();
                      }}
                      className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
                    >
                      Scratch Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveScratchCard(null)}
                      className="text-xs text-gray-500 font-semibold"
                    >
                      Maybe Later
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {subView === "settings" && (
            <div className="space-y-3">
              {/* Account & Preferences */}
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-1">
                Account &amp; Preferences
              </div>
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-gray-900">Language</div>
                    <div className="text-[10px] text-gray-500">App display language</div>
                  </div>
                  <select
                    value={String(appSettings.language || appSettings.preferredLanguage || "en")}
                    onChange={(e) => setAppSettings((s) => ({ ...s, language: e.target.value }))}
                    className="rounded-lg border border-purple-200 px-2 py-1 text-xs text-gray-800"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="ml">Malayalam</option>
                  </select>
                </div>
                <label className="flex items-center justify-between px-3 py-2.5 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-gray-900">Show Online Status</div>
                    <div className="text-[10px] text-gray-500">Let others see when you&apos;re active</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(appSettings.showOnlineStatus ?? true)}
                    onChange={(e) => setAppSettings((s) => ({ ...s, showOnlineStatus: e.target.checked }))}
                    className="accent-purple-600 h-4 w-4"
                  />
                </label>
                <label className="flex items-center justify-between px-3 py-2.5 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-gray-900">Discoverable on Radar</div>
                    <div className="text-[10px] text-gray-500">Appear in Nearby Radar</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(appSettings.discoverableOnRadar ?? true)}
                    onChange={(e) => setAppSettings((s) => ({ ...s, discoverableOnRadar: e.target.checked }))}
                    className="accent-purple-600 h-4 w-4"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  request({
                    method: "PUT",
                    url: "/security/privacy",
                    data: {
                      language: appSettings.language || "en",
                      showOnlineStatus: Boolean(appSettings.showOnlineStatus ?? true),
                      discoverableOnRadar: Boolean(appSettings.discoverableOnRadar ?? true),
                    },
                  })
                }
                className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
              >
                Save Settings (PUT /security/privacy)
              </button>

              {/* App & Legal */}
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-1">
                App &amp; Legal
              </div>
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                {[
                  { id: "terms", label: "Terms & Conditions" },
                  { id: "privacy_policy", label: "Privacy Policy" },
                  { id: "blocked", label: "Blocked Users" },
                  { id: "pause", label: "Pause / Deactivate Account" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSubView(item.id as ProfileSubView)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-gray-800 hover:bg-purple-50/50"
                  >
                    <span>{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="w-full rounded-full border border-rose-200 bg-white text-rose-600 py-2 text-xs font-bold"
              >
                Log Out
              </button>

              <button
                type="button"
                onClick={() => setSubView("delete_account")}
                className="w-full text-center text-xs font-bold text-rose-600 py-1"
              >
                Delete Account
              </button>

              {showLogoutModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                  <div className="w-full max-w-xs rounded-3xl bg-white p-5 text-center space-y-3 shadow-2xl text-gray-900">
                    <h3 className="text-base font-bold">Log Out?</h3>
                    <p className="text-[11px] text-gray-500">
                      Are you sure you want to log out of your account?
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        await request({ method: "POST", url: "/auth/logout" });
                        setShowLogoutModal(false);
                      }}
                      className="w-full rounded-full bg-rose-50 text-rose-600 py-2 text-xs font-bold"
                    >
                      Log Out Current Device
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await request({ method: "POST", url: "/auth/logout-all" });
                        setShowLogoutModal(false);
                      }}
                      className="w-full rounded-full bg-rose-600 text-white py-2 text-xs font-bold"
                    >
                      Log Out All Devices
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLogoutModal(false)}
                      className="text-xs text-gray-500 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {subView === "terms" && (
            <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5 text-xs text-gray-700">
              <div className="font-bold text-sm text-gray-900">
                {termsQuery.data?.data?.title || "Terms & Conditions"}
              </div>
              {termsQuery.data?.data?.lastUpdated && (
                <div className="text-[10px] text-purple-600 font-semibold">
                  Last updated: {termsQuery.data.data.lastUpdated}
                </div>
              )}
              <p className="text-[11px]">{termsQuery.data?.data?.intro || "Loading..."}</p>
              {(termsQuery.data?.data?.sections || []).map((s, i) => (
                <div key={i} className="rounded-xl bg-purple-50/40 p-2.5 space-y-1">
                  <div className="font-bold text-gray-900">{s.title}</div>
                  <p className="text-[11px] text-gray-600">{s.body}</p>
                </div>
              ))}
            </div>
          )}

          {subView === "privacy_policy" && (
            <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5 text-xs text-gray-700">
              <div className="font-bold text-sm text-gray-900">
                {legalPrivacyQuery.data?.data?.title || "Privacy Policy"}
              </div>
              {legalPrivacyQuery.data?.data?.lastUpdated && (
                <div className="text-[10px] text-purple-600 font-semibold">
                  Last updated: {legalPrivacyQuery.data.data.lastUpdated}
                </div>
              )}
              <p className="text-[11px]">{legalPrivacyQuery.data?.data?.intro || "Loading..."}</p>
              {(legalPrivacyQuery.data?.data?.sections || []).map((s, i) => (
                <div key={i} className="rounded-xl bg-purple-50/40 p-2.5 space-y-1">
                  <div className="font-bold text-gray-900">{s.title}</div>
                  <p className="text-[11px] text-gray-600">{s.body}</p>
                </div>
              ))}
            </div>
          )}

          {subView === "pause" && (
            <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-3">
              <div className="text-xs font-bold text-gray-900">Why are you pausing?</div>
              {["Taking a break", "Met someone special", "Too many notifications", "Other"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setPauseReason(r)}
                  className={`w-full text-left rounded-xl border px-3 py-2 text-xs font-semibold ${
                    pauseReason === r ? "border-purple-600 bg-purple-50 text-purple-900" : "border-purple-100 text-gray-700"
                  }`}
                >
                  {r}
                </button>
              ))}
              <button
                type="button"
                onClick={() => request({ method: "POST", url: "/security/pause", data: { mode: "pause", reason: pauseReason } })}
                className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
              >
                Pause My Account
              </button>
              <button
                type="button"
                onClick={() => request({ method: "POST", url: "/security/resume" })}
                className="w-full rounded-full border border-purple-200 text-purple-700 py-2 text-xs font-bold"
              >
                Resume Account
              </button>
            </div>
          )}

          {subView === "blocked" && (
            <div className="space-y-2.5">
              {((blocksQuery.data?.data?.blocks as Array<Record<string, unknown>>) || []).length === 0 ? (
                <div className="rounded-2xl bg-white border border-purple-100 p-4 text-center text-xs text-gray-500">
                  No blocked users.
                </div>
              ) : (
                ((blocksQuery.data?.data?.blocks as Array<Record<string, unknown>>) || []).map((b, i) => {
                  const uid = String(b.blockedUserId || b.id || b._id || i);
                  return (
                    <div key={uid} className="rounded-2xl bg-white border border-purple-100 p-3 flex items-center justify-between text-xs">
                      <span className="font-bold text-gray-900">{String(b.name || uid)}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await request({ method: "DELETE", url: `/blocks/${uid}` });
                          blocksQuery.refetch();
                        }}
                        className="rounded-full bg-purple-100 text-purple-700 px-3 py-1 text-[11px] font-semibold"
                      >
                        Unblock
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {subView === "delete_account" && (
            <div className="rounded-2xl bg-white border border-rose-200 p-3 space-y-3">
              <div className="text-xs font-bold text-rose-600">Permanent Action — Why are you leaving?</div>
              {["Found a partner", "Privacy concerns", "Not enough matches", "Other"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setDeleteReason(r)}
                  className={`w-full text-left rounded-xl border px-3 py-2 text-xs font-semibold ${
                    deleteReason === r ? "border-rose-500 bg-rose-50 text-rose-900" : "border-purple-100 text-gray-700"
                  }`}
                >
                  {r}
                </button>
              ))}
              <label className="flex items-center gap-2 text-xs text-gray-700">
                <input type="checkbox" checked={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.checked)} />
                I understand that this action is permanent and irreversible.
              </label>
              <button
                type="button"
                disabled={!deleteConfirm}
                onClick={() =>
                  request({
                    method: "DELETE",
                    url: "/security/account",
                    data: { reason: deleteReason, confirmText: "DELETE" },
                  })
                }
                className="w-full rounded-full bg-rose-600 text-white py-2 text-xs font-bold disabled:opacity-40"
              >
                Permanently Delete Account
              </button>
              <button
                type="button"
                onClick={() => setSubView("settings")}
                className="w-full rounded-full border border-purple-200 text-gray-700 py-2 text-xs font-bold"
              >
                Keep My Account
              </button>
            </div>
          )}

          {subView === "security" && (
            <div className="space-y-3">
              {/* Security Status Card */}
              <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                        Security Status
                        <span className="rounded-full bg-purple-100 text-purple-700 px-2 py-0.5 text-[9px] font-bold">
                          STRONG
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500">Protected with 2FA &amp; biometric lock</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => privacyQuery.refetch()}
                    className="text-[10px] text-purple-600 font-semibold"
                  >
                    Refresh
                  </button>
                </div>
                <div className="rounded-xl bg-emerald-50 px-3 py-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-gray-700 font-medium">Core Safeguards Enabled</span>
                  <span className="font-bold text-purple-700">100%</span>
                </div>
              </div>

              {/* Account Protection */}
              <div className="text-[11px] font-bold text-gray-700 px-1">Account Protection</div>
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                {[
                  { key: "twoFactorEnabled", title: "Two-Factor Authentication", sub: "SMS & Authenticator App" },
                  { key: "biometricLockEnabled", title: "Face ID & Biometrics", sub: "Instant entry & unlock" },
                  { key: "loginAlertsEnabled", title: "Login Alerts", sub: "Notify on new sign-in" },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between px-3 py-2.5 cursor-pointer">
                    <div>
                      <div className="text-xs font-semibold text-gray-900">{item.title}</div>
                      <div className="text-[10px] text-gray-500">{item.sub}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(privacy[item.key])}
                      onChange={(e) => setPrivacy((p) => ({ ...p, [item.key]: e.target.checked }))}
                      className="accent-purple-600 h-4 w-4"
                    />
                  </label>
                ))}
              </div>

              {/* Discovery & Visibility */}
              <div className="text-[11px] font-bold text-gray-700 px-1">Discovery &amp; Visibility</div>
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                {[
                  { key: "incognitoMode", title: "Incognito Ghost Mode", sub: "Browse invisibly on Radar", vip: true },
                  { key: "showLocation", title: "Distance Visibility", sub: "Show city neighborhood only" },
                  { key: "showOnlineStatus", title: "Active Status Indicator", sub: "Let matches see when online" },
                  { key: "showReadReceipts", title: "Direct Read Receipts", sub: "Show checkmarks in chat" },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between px-3 py-2.5 cursor-pointer">
                    <div>
                      <div className="text-xs font-semibold text-gray-900 flex items-center gap-1.5">
                        {item.title}
                        {item.vip && (
                          <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[9px] font-bold">
                            VIP
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-500">{item.sub}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(privacy[item.key])}
                      onChange={(e) => setPrivacy((p) => ({ ...p, [item.key]: e.target.checked }))}
                      className="accent-purple-600 h-4 w-4"
                    />
                  </label>
                ))}
              </div>

              {/* Safety & Interactions */}
              <div className="text-[11px] font-bold text-gray-700 px-1">Safety &amp; Interactions</div>
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                <label className="flex items-center justify-between px-3 py-2.5 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-gray-900">Blur Album Media</div>
                    <div className="text-[10px] text-gray-500">Screenshot &amp; media protection</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(privacy.screenshotProtection)}
                    onChange={(e) => setPrivacy((p) => ({ ...p, screenshotProtection: e.target.checked }))}
                    className="accent-purple-600 h-4 w-4"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => request({ url: "/blocks" })}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-purple-50/50"
                >
                  <div>
                    <div className="text-xs font-semibold text-gray-900">Blocked Accounts</div>
                    <div className="text-[10px] text-gray-500">View restricted accounts (GET /blocks)</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => request({ method: "PUT", url: "/security/privacy", data: privacy })}
                className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
              >
                Save Security Settings (PUT /security/privacy)
              </button>

              <button
                type="button"
                onClick={() => request({ method: "POST", url: "/security/pause", data: { mode: "pause", reason: "QA" } })}
                className="w-full rounded-full bg-purple-700 text-white py-2 text-xs font-bold"
              >
                Pause &amp; Deactivate Account
              </button>

              <button
                type="button"
                onClick={() =>
                  request({
                    method: "DELETE",
                    url: "/security/account",
                    data: { confirmText: "DELETE", reason: "QA cleanup" },
                  })
                }
                className="w-full rounded-full bg-rose-50 text-rose-600 py-2 text-xs font-bold"
              >
                Permanently Delete Profile
              </button>
            </div>
          )}

          {subView === "support" && (
            <div className="space-y-3">
              {!ticketId ? (
                <>
                  <div className="text-center text-sm font-bold text-gray-900">How can we help?</div>
                  <div className="flex gap-1.5">
                    <input
                      value={ticketSubject}
                      onChange={(e) => setTicketSubject(e.target.value)}
                      placeholder="Search articles, questions, billing..."
                      className="flex-1 rounded-full border border-purple-200 bg-white px-3.5 py-2 text-xs text-gray-800 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => topicsQuery.refetch()}
                      className="rounded-full bg-purple-100 text-purple-700 px-3 py-1 text-[11px] font-semibold"
                    >
                      Search
                    </button>
                  </div>

                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Browse Topics</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "account_verification", label: "Account & Verification" },
                      { id: "coins_billing", label: "Coins & Billing" },
                      { id: "safety_reporting", label: "Safety & Reporting" },
                      { id: "calls_chats", label: "Chats & Invites" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTicketTopic(t.id);
                          topicsQuery.refetch();
                        }}
                        className={`rounded-2xl border p-3 text-left text-xs font-semibold transition ${
                          ticketTopic === t.id
                            ? "border-purple-600 bg-purple-50 text-purple-900"
                            : "border-purple-100 bg-white text-gray-800"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    Frequently Asked Questions
                  </div>
                  <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 text-xs text-gray-700">
                    {[
                      "How do coins and chat billing work?",
                      "How do I verify my profile photos?",
                      "How do I discreetly block or report someone?",
                      "Can I pause my account temporarily?",
                    ].map((q) => (
                      <div key={q} className="px-3 py-2.5 flex items-center justify-between">
                        <span>{q}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const res = await request<{
                        data?: {
                          ticket?: {
                            id?: string;
                            _id?: string;
                            messages?: Array<{ _id?: string; senderType?: string; text?: string }>;
                          };
                        };
                      }>({
                        method: "POST",
                        url: "/support/tickets",
                        data: {
                          topic: ticketTopic,
                          subject: ticketSubject || "Live Support",
                          message: ticketMessage,
                          priority: "medium",
                        },
                      });
                      const tid = res?.data?.ticket?.id || res?.data?.ticket?._id;
                      if (tid) setTicketId(tid);
                      if (res?.data?.ticket?.messages) setTicketMessages(res.data.ticket.messages);
                    }}
                    className="w-full rounded-full bg-purple-600 text-white py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Chat with Support
                  </button>
                </>
              ) : (
                <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-50 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
                        L
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-900">Leo • Support</div>
                        <div className="text-[10px] text-emerald-600 font-semibold">Online</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await request({ method: "PATCH", url: `/support/tickets/${ticketId}/close` });
                        setTicketId("");
                      }}
                      className="text-[10px] text-rose-600 font-semibold"
                    >
                      Close Ticket
                    </button>
                  </div>

                  <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
                    {ticketMessages.length === 0 ? (
                      <div className="rounded-2xl rounded-tl-none bg-purple-50 p-2.5 text-gray-800 max-w-[85%]">
                        Hi! How can we help you today?
                      </div>
                    ) : (
                      ticketMessages.map((m, idx) => (
                        <div
                          key={m._id || idx}
                          className={`rounded-2xl p-2.5 max-w-[85%] ${
                            m.senderType === "user"
                              ? "ml-auto rounded-tr-none bg-purple-600 text-white"
                              : "rounded-tl-none bg-purple-50 text-gray-800"
                          }`}
                        >
                          {m.text}
                        </div>
                      ))
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {["Coin recharge", "Verification", "Billing", "Safety"].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setReplyText(chip)}
                          className="rounded-full border border-purple-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-purple-700"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-1.5 pt-1">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 rounded-full border border-purple-200 px-3 py-1.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await request<{
                          data?: { ticket?: { messages?: Array<{ _id?: string; senderType?: string; text?: string }> } };
                        }>({
                          method: "POST",
                          url: `/support/tickets/${ticketId}/messages`,
                          data: { text: replyText },
                        });
                        if (res?.data?.ticket?.messages) setTicketMessages(res.data.ticket.messages);
                        setReplyText("");
                      }}
                      className="rounded-full bg-purple-600 text-white px-3.5 py-1.5 text-xs font-bold"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Bottom Prototype Footer */}
        <div className="flex items-center justify-around border-t border-purple-100 bg-white px-2 py-2 text-[10px] font-semibold text-gray-500">
          <button type="button" onClick={() => setActiveTab("profile")} className="flex flex-col items-center gap-0.5 text-purple-600">
            <User className="w-4 h-4" /> Profile
          </button>
          <button type="button" onClick={() => setActiveTab("nearby")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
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
