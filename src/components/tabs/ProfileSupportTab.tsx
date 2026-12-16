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
} from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

type ProfileSubView = "home" | "personal" | "security" | "scratch" | "support" | "settings";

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

  const [aboutMe, setAboutMe] = useState("Looking to connect with someone genuine.");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedWhatBringsYou, setSelectedWhatBringsYou] = useState<string[]>([]);
  const [privacy, setPrivacy] = useState<Record<string, boolean>>({});
  const [appSettings, setAppSettings] = useState<Record<string, unknown>>({
    preferredLanguage: "en",
  });
  const [ticketTopic, setTicketTopic] = useState("account");
  const [ticketSubject, setTicketSubject] = useState("QA Test Ticket");
  const [ticketMessage, setTicketMessage] = useState("Testing support flow");
  const [ticketId, setTicketId] = useState("");
  const [replyText, setReplyText] = useState("Follow-up message");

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

  const walletQuery = useQuery({
    queryKey: ["profile-wallet", activeToken],
    queryFn: () => request<{ data?: { wallet?: { availableCoins?: number } } }>({ url: "/wallet" }),
    enabled: Boolean(activeToken),
  });

  const scratchQuery = useQuery({
    queryKey: ["scratch-cards", activeToken],
    queryFn: () =>
      request<{ data?: { cards?: Array<Record<string, unknown>>; unscratchedCount?: number } }>({
        url: "/scratch-cards",
      }),
    enabled: Boolean(activeToken && subView === "scratch"),
  });

  const settingsQuery = useQuery({
    queryKey: ["profile-settings", activeToken],
    queryFn: async () => {
      const res = await request<{ data?: Record<string, unknown> }>({ url: "/profile/settings" });
      if (res?.data) setAppSettings(res.data);
      return res;
    },
    enabled: Boolean(activeToken && subView === "settings"),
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

  const meData = (meQuery.data?.data?.profile || meQuery.data?.data || {}) as Record<string, unknown>;
  const userObj = (meQuery.data?.data?.user || {}) as Record<string, unknown>;
  const unreadNotifs = Number(meQuery.data?.data?.unreadNotificationsCount ?? 0);
  const unscratchedCards = Number(meQuery.data?.data?.unscratchedScratchCardsCount ?? 0);
  const availableCoins = walletQuery.data?.data?.wallet?.availableCoins ?? 0;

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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                    onClick={() => request({ url: "/wallet/coin-transactions" })}
                    className="rounded-full bg-white/20 hover:bg-white/30 px-3 py-1 text-[11px] font-semibold"
                  >
                    Transactions
                  </button>
                </div>
              </div>

              {/* Menu List */}
              <div className="rounded-2xl bg-white border border-purple-100 divide-y divide-purple-50 shadow-sm">
                {[
                  { id: "personal", label: "Personal Information", icon: User, dot: false },
                  { id: "security", label: "Security & Privacy", icon: Shield, dot: false },
                  { id: "notifications", label: "Notifications", icon: Bell, dot: unreadNotifs > 0 },
                  { id: "scratch", label: "Scratch Cards", icon: Gift, dot: unscratchedCards > 0 },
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium border transition ${
                          active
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

              {/* 6-Photo Grid */}
              {Array.isArray(meData.photos) && meData.photos.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(meData.photos as string[]).slice(0, 6).map((url, idx) => (
                    <img key={idx} src={url} alt="My photo" className="h-24 w-full object-cover rounded-xl" />
                  ))}
                </div>
              )}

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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                onClick={() => request({ url: "/profiles/me/posts?exclusiveOnly=false&page=1&limit=20" })}
                className="w-full rounded-full border border-purple-300 bg-white text-purple-700 py-1.5 text-xs font-semibold"
              >
                Load My Posts (GET /profiles/me/posts)
              </button>
            </div>
          )}

          {subView === "scratch" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800">
                  Scratch Cards ({scratchQuery.data?.data?.unscratchedCount ?? 0} unscratched)
                </span>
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                  onClick={() => scratchQuery.refetch()}
                  className="text-[11px] text-purple-600 font-semibold"
                >
                  Reload
                </button>
              </div>
              {((scratchQuery.data?.data?.cards as Array<Record<string, unknown>>) || []).map((c, i) => {
                const cid = String(c.id || c._id || i);
                return (
                  <div key={cid} className="rounded-2xl bg-white border border-purple-100 p-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-gray-900">
                        {String(c.title || "Bonus Coins")} • {String(c.rewardCoins ?? 0)} Coins
                      </div>
                      <div className="text-[10px] text-gray-500">Status: {String(c.status || "unscratched")}</div>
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                      disabled={c.status === "scratched"}
                      onClick={async () => {
                        await request({ method: "POST", url: `/scratch-cards/${cid}/scratch` });
                        scratchQuery.refetch();
                        walletQuery.refetch();
                      }}
                      className="rounded-full bg-purple-600 text-white px-3 py-1 text-[11px] font-semibold disabled:opacity-40"
                    >
                      {c.status === "scratched" ? "Scratched" : "Scratch!"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {subView === "settings" && (
            <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800">App Settings</span>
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                  onClick={() => settingsQuery.refetch()}
                  className="text-[11px] text-purple-600 font-semibold"
                >
                  Load
                </button>
              </div>
              <input
                value={String(appSettings.preferredLanguage || "en")}
                onChange={(e) => setAppSettings((s) => ({ ...s, preferredLanguage: e.target.value }))}
                placeholder="Preferred Language (en)"
                className="w-full rounded-lg border border-purple-200 px-2.5 py-1.5 text-xs text-gray-800"
              />
              {APP_SETTINGS_TOGGLES.map((k) => (
                <label key={k} className="flex items-center justify-between text-xs text-gray-700">
                  <span>{k}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(appSettings[k])}
                    onChange={(e) => setAppSettings((s) => ({ ...s, [k]: e.target.checked }))}
                  />
                </label>
              ))}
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                onClick={() => request({ method: "PUT", url: "/profile/settings", data: appSettings })}
                className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
              >
                Save Settings (PUT /profile/settings)
              </button>
            </div>
          )}

          {subView === "security" && (
            <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800">Security & Privacy</span>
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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

              <button type="button" onClick={() => privacyQuery.refetch()} className="text-[11px] text-purple-600 font-semibold">
                  Load
                </button>
              </div>
              <div className="grid grid-cols-1 gap-1.5 text-xs">
                {PRIVACY_TOGGLES.map((key) => (
                  <label key={key} className="flex items-center justify-between text-gray-700">
                    <span>{key}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(privacy[key])}
                      onChange={(e) => setPrivacy((p) => ({ ...p, [key]: e.target.checked }))}
                    />
                  </label>
                ))}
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                onClick={() => request({ method: "PUT", url: "/security/privacy", data: privacy })}
                className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
              >
                Save Privacy (PUT /security/privacy)
              </button>
              <div className="flex gap-2">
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                  onClick={() => request({ method: "POST", url: "/security/pause", data: { mode: "pause", reason: "QA" } })}
                  className="flex-1 rounded-full border border-purple-200 py-1 text-[11px] font-semibold"
                >
                  Pause
                </button>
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                  onClick={() => request({ method: "POST", url: "/security/resume" })}
                  className="flex-1 rounded-full border border-purple-200 py-1 text-[11px] font-semibold"
                >
                  Resume
                </button>
              </div>
            </div>
          )}

          {subView === "support" && (
            <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-2.5">
              <div className="flex gap-2">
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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

              <button type="button" onClick={() => topicsQuery.refetch()} className="flex-1 rounded-full border border-purple-200 py-1 text-[11px] font-semibold">
                  Topics
                </button>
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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

              <button type="button" onClick={() => ticketsQuery.refetch()} className="flex-1 rounded-full border border-purple-200 py-1 text-[11px] font-semibold">
                  My Tickets
                </button>
              </div>
              <input value={ticketTopic} onChange={(e) => setTicketTopic(e.target.value)} placeholder="Topic" className="w-full rounded-lg border border-purple-200 px-2.5 py-1 text-xs" />
              <input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-purple-200 px-2.5 py-1 text-xs" />
              <input value={ticketMessage} onChange={(e) => setTicketMessage(e.target.value)} placeholder="Message" className="w-full rounded-lg border border-purple-200 px-2.5 py-1 text-xs" />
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                onClick={async () => {
                  const res = await request<{ data?: { ticket?: { id?: string } } }>({
                    method: "POST",
                    url: "/support/tickets",
                    data: { topic: ticketTopic, subject: ticketSubject, message: ticketMessage, priority: "medium" },
                  });
                  if (res?.data?.ticket?.id) setTicketId(res.data.ticket.id);
                }}
                className="w-full rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
              >
                Create Ticket
              </button>
              {ticketId && (
                <div className="flex gap-1.5">
                  <input value={replyText} onChange={(e) => setReplyText(e.target.value)} className="flex-1 rounded-lg border border-purple-200 px-2 py-1 text-xs" />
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
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                          active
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
                    onClick={() => request({ method: "POST", url: `/support/tickets/${ticketId}/messages`, data: { text: replyText } })}
                    className="rounded-lg bg-purple-600 text-white px-2.5 py-1 text-xs"
                  >
                    Reply
                  </button>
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
