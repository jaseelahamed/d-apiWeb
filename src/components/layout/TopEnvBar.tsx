"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Coins, PanelRightClose, PanelRightOpen, Radio, RefreshCw, Server, UserCheck } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useApiClient } from "@/lib/apiClient";

export function TopEnvBar() {
  const {
    apiBaseUrl,
    socketUrl,
    setApiBaseUrl,
    activeRole,
    setActiveRole,
    sessions,
    activeToken,
    inspectorOpen,
    setInspectorOpen,
    socketConnected,
  } = useAppStore();
  const { request } = useApiClient();
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [showTopUp, setShowTopUp] = useState(false);
  const [showApiMap, setShowApiMap] = useState(false);
  const [customCoins, setCustomCoins] = useState("100");
  const [orderId, setOrderId] = useState("");

  const walletQuery = useQuery({
    queryKey: ["wallet", activeRole, activeToken],
    queryFn: () => request<{ data?: { wallet?: { availableCoins?: number } } }>({ url: "/wallet" }),
    enabled: Boolean(activeToken),
    refetchInterval: 30000,
  });

  const availableCoins = walletQuery.data?.data?.wallet?.availableCoins ?? 0;

  return (
    <>
    <header className="sticky top-0 z-30 border-b border-[#243047] bg-[#0f1523]/95 backdrop-blur px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Brand & Environment URL */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 pr-2 border-r border-[#243047]">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="text-sm font-bold tracking-tight text-white">Dating API QA</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onBlur={() => setApiBaseUrl(urlInput)}
              onKeyDown={(e) => e.key === "Enter" && setApiBaseUrl(urlInput)}
              className="w-72 md:w-80 rounded bg-[#080c14] border border-[#2a3750] px-2 py-1 text-xs text-gray-200 font-mono focus:border-rose-500 outline-none"
              placeholder="API Base URL"
            />
            <button
              type="button"
              onClick={() => {
                const next = apiBaseUrl.includes("localhost")
                  ? "https://datingbackend.seclobtechnologies.com/api/v1"
                  : "http://localhost:5000/api/v1";
                setUrlInput(next);
                setApiBaseUrl(next);
              }}
              className="rounded bg-[#1f2937] hover:bg-[#374151] px-2 py-1 text-[11px] font-medium text-gray-300 border border-[#374151]"
            >
              {apiBaseUrl.includes("localhost") ? "Use Prod" : "Use Local"}
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-gray-400 bg-[#080c14] px-2 py-1 rounded border border-[#1e293b]">
            <Radio className={`w-3 h-3 ${socketConnected ? "text-emerald-400" : "text-gray-500"}`} />
            <span className="font-mono truncate max-w-[200px]">{socketUrl}</span>
          </div>
        </div>

        {/* Right: Dual Session Switcher, Coin Pill & Inspector Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Dual Session Switcher */}
          <div className="flex items-center rounded-lg bg-[#080c14] p-0.5 border border-[#243047]">
            <button
              type="button"
              onClick={() => setActiveRole("customer")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                activeRole === "customer"
                  ? "bg-rose-600 text-white"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>User A: Customer</span>
              {sessions.customer?.accessToken && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Logged in" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveRole("executive")}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                activeRole === "executive"
                  ? "bg-indigo-600 text-white"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>User B: Executive</span>
              {sessions.executive?.accessToken && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Logged in" />
              )}
            </button>
          </div>

          {/* Live Coin Balance Pill + Top-Up */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => walletQuery.refetch()}
              disabled={!activeToken}
              className="flex items-center gap-1.5 rounded-l-full bg-amber-500/10 border border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-40"
              title="Click to refresh GET /wallet"
            >
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{activeToken ? `${availableCoins} Coins` : "No Token"}</span>
              <RefreshCw className={`w-3 h-3 ${walletQuery.isFetching ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              disabled={!activeToken}
              onClick={() => setShowTopUp(true)}
              className="rounded-r-full bg-amber-500/20 border border-l-0 border-amber-500/30 px-2 py-1 text-xs font-bold text-amber-200 hover:bg-amber-500/30 disabled:opacity-40"
              title="Top-Up Coins"
            >
              +
            </button>
          </div>

          {/* API Map & Inspector Toggle */}
          <button
            type="button"
            onClick={() => setShowApiMap(true)}
            className="qa-btn qa-btn-secondary py-1 px-2.5 text-xs text-sky-300"
          >
            API Map
          </button>
          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            className="qa-btn qa-btn-secondary py-1 px-2.5 text-xs"
          >
            {inspectorOpen ? (
              <>
                <PanelRightClose className="w-3.5 h-3.5" /> Hide Inspector
              </>
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5" /> Inspector
              </>
            )}
          </button>
        </div>
      </div>
    </header>

      {showTopUp && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="qa-card max-w-sm w-full space-y-3 border-amber-500/40">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300">Top-Up Coins</h3>
              <button type="button" onClick={() => setShowTopUp(false)} className="text-xs text-gray-400">
                Close
              </button>
            </div>
            <button
              type="button"
              onClick={() => request({ url: "/coin-packages" })}
              className="qa-btn qa-btn-secondary w-full text-xs"
            >
              GET /coin-packages
            </button>
            <div className="flex gap-2">
              <input
                value={customCoins}
                onChange={(e) => setCustomCoins(e.target.value)}
                placeholder="Custom Coins"
                className="qa-input"
              />
              <button
                type="button"
                disabled={!orderId}
                onClick={async () => {
                  const res = await request<{ data?: { orderId?: string; order?: { id?: string } } }>({
                    method: "POST",
                    url: "/wallet/create-order",
                    data: { customCoins: Number(customCoins) },
                  });
                  const oid = res?.data?.orderId || res?.data?.order?.id;
                  if (oid) setOrderId(oid);
                }}
                className="qa-btn qa-btn-primary shrink-0 text-xs"
              >
                Create Order
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="razorpay_order_id"
                className="qa-input"
              />
              <button
                type="button"
                disabled={!orderId}
                onClick={async () => {
                  await request({
                    method: "POST",
                    url: "/wallet/verify-order",
                    data: {
                      razorpay_order_id: orderId,
                      razorpay_payment_id: `pay_qa_${Date.now()}`,
                      razorpay_signature: "qa_sig",
                    },
                  });
                  walletQuery.refetch();
                }}
                className="qa-btn qa-btn-emerald shrink-0 text-xs"
              >
                Verify
              </button>
            </div>
          </div>
        </div>
      )}

      {showApiMap && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="qa-card max-w-3xl w-full max-h-[85vh] flex flex-col space-y-3 border-sky-500/40">
            <div className="flex items-center justify-between border-b border-[#243047] pb-2">
              <h3 className="text-sm font-bold text-sky-300">Figma Screen → Backend API Map</h3>
              <button type="button" onClick={() => setShowApiMap(false)} className="text-xs text-gray-400 hover:text-white">
                Close
              </button>
            </div>
            <div className="overflow-y-auto text-xs space-y-2 pr-1">
              {[
                ["Auth: Login", "POST /auth/customer/login | POST /auth/companion/login"],
                ["Auth: Forgot Password", "POST /auth/password/forgot → POST /auth/otp/verify → POST /auth/password/reset"],
                ["Auth: Signup & Onboarding", "POST /auth/customer/signup → POST /auth/upload-avatar → PUT /profile/photos → PUT /profile/location → PUT /profile/preferences"],
                ["Home: Coins & Top-Up", "GET /wallet, GET /coin-packages, POST /wallet/create-order, POST /wallet/verify-order"],
                ["Home: Active Now & Feed", "GET /feed/active-executives, GET /feed, POST /posts, POST /posts/:id/like|comments|save"],
                ["Others Profile & Unlock", "GET /profiles/:userId, GET /profiles/:userId/posts?exclusiveOnly=true|false, POST /payments/razorpay/post-unlock-order, POST /payments/razorpay/post-unlock-verify"],
                ["Nearby & Invitations", "GET /profile/radar, GET /activities/nearby, POST /activities, POST /activities/:id/invite, GET /activities/invitations/sent|received, PATCH /activities/invitations/:id"],
                ["Likes & Following", "POST /likes, GET /likes/received, POST /likes/:userId/reveal, POST /likes/:userId/chat-match, GET /profiles/me/followers|following"],
                ["Notifications", "GET /notifications?tab=all|invitations, PATCH /notifications/:id/read, PATCH /notifications/read-all, POST /notifications/device-token"],
                ["Chat & Calls", "GET /conversations, POST /conversations, GET/POST /conversations/:id/messages, POST /audio-calls, POST /video-calls, POST /sessions/:id/accept|start|end|signal/token, GET /sessions/:id/billing-status"],
              ].map(([screen, api]) => (
                <div key={screen} className="rounded bg-[#0d1320] border border-[#243047] p-2">
                  <div className="font-bold text-white">{screen}</div>
                  <div className="font-mono text-[11px] text-emerald-300 mt-0.5">{api}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
