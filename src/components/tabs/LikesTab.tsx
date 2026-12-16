"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Heart, Sparkles, Eye, MessageCircle, X, Users } from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

export function LikesTab() {
  const { request } = useApiClient();
  const { activeToken, setActiveTab, setSelectedConversationId } = useAppStore();
  const [targetUserId, setTargetUserId] = useState("");

  const receivedQuery = useQuery({
    queryKey: ["likes-received", activeToken],
    queryFn: () =>
      request<{ data?: { likes?: Array<Record<string, unknown>> } }>({
        url: "/likes/received?page=1&limit=20&q=&verifiedOnly=false",
      }),
    enabled: Boolean(activeToken),
  });

  const sentQuery = useQuery({
    queryKey: ["likes-sent", activeToken],
    queryFn: () => request({ url: "/likes/sent" }),
    enabled: false,
  });

  const matchesQuery = useQuery({
    queryKey: ["likes-matches", activeToken],
    queryFn: () => request({ url: "/likes/matches" }),
    enabled: false,
  });

  const followersQuery = useQuery({
    queryKey: ["my-followers", activeToken],
    queryFn: () => request({ url: "/profiles/me/followers?q=&page=1&limit=20" }),
    enabled: false,
  });

  const followingQuery = useQuery({
    queryKey: ["my-following", activeToken],
    queryFn: () => request({ url: "/profiles/me/following?q=&page=1&limit=20" }),
    enabled: false,
  });

  const receivedLikes = (receivedQuery.data?.data?.likes as Array<Record<string, unknown>>) || [];

  return (
    <div className="space-y-4">
      {/* Swipe / Like Action */}
      <div className="qa-card flex flex-wrap items-center gap-2">
        <input
          value={targetUserId}
          onChange={(e) => setTargetUserId(e.target.value)}
          placeholder="Target User ID for Swipe/Like"
          className="qa-input flex-1 min-w-[200px]"
        />
        <button
          type="button"
          disabled={!targetUserId}
          onClick={() => request({ method: "POST", url: "/likes", data: { targetUserId, type: "like" } })}
          className="qa-btn qa-btn-primary"
        >
          <Heart className="w-3.5 h-3.5" /> Like
        </button>
        <button
          type="button"
          disabled={!targetUserId}
          onClick={() => request({ method: "POST", url: "/likes", data: { targetUserId, type: "super_like" } })}
          className="qa-btn qa-btn-emerald"
        >
          <Sparkles className="w-3.5 h-3.5" /> Super Like
        </button>
        <button
          type="button"
          disabled={!targetUserId}
          onClick={() => request({ method: "POST", url: "/likes", data: { targetUserId, type: "pass" } })}
          className="qa-btn qa-btn-secondary"
        >
          Pass
        </button>
      </div>

      {/* Liked You Grid */}
      <div className="qa-card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Liked You Grid ({receivedLikes.length})</h2>
          <button type="button" onClick={() => receivedQuery.refetch()} className="qa-btn qa-btn-secondary py-1 px-2 text-xs">
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {receivedLikes.map((item, idx) => {
            const uid = String(item.userId || item.id || item._id || idx);
            return (
              <div key={uid} className="rounded-lg border border-[#243047] bg-[#0d1320] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{String(item.name || "Admirer")}</span>
                  <span className="text-[11px] text-emerald-300">
                    {item.matchPercentage ? `${item.matchPercentage}%` : ""} {String(item.distanceText || "")}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => request({ method: "POST", url: `/likes/${uid}/reveal` })}
                    className="qa-btn qa-btn-secondary py-1 px-2 text-[11px]"
                  >
                    <Eye className="w-3 h-3 text-amber-400" /> Reveal
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await request<{ data?: { conversationId?: string } }>({
                        method: "POST",
                        url: `/likes/${uid}/chat-match`,
                      });
                      if (res?.data?.conversationId) {
                        setSelectedConversationId(res.data.conversationId);
                        setActiveTab("chat");
                      }
                    }}
                    className="qa-btn qa-btn-emerald py-1 px-2 text-[11px]"
                  >
                    <MessageCircle className="w-3 h-3" /> Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => request({ method: "DELETE", url: `/likes/${uid}` })}
                    className="qa-btn qa-btn-secondary py-1 px-2 text-[11px] text-rose-300"
                  >
                    <X className="w-3 h-3" /> Dismiss
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sent, Matches, Followers & Following */}
      <div className="qa-card space-y-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => sentQuery.refetch()} className="qa-btn qa-btn-secondary text-xs">
            GET /likes/sent
          </button>
          <button type="button" onClick={() => matchesQuery.refetch()} className="qa-btn qa-btn-secondary text-xs">
            GET /likes/matches
          </button>
          <button type="button" onClick={() => followersQuery.refetch()} className="qa-btn qa-btn-secondary text-xs">
            <Users className="w-3.5 h-3.5" /> GET /profiles/me/followers
          </button>
          <button type="button" onClick={() => followingQuery.refetch()} className="qa-btn qa-btn-secondary text-xs">
            <Users className="w-3.5 h-3.5" /> GET /profiles/me/following
          </button>
        </div>
        {sentQuery.data !== undefined && <JsonView data={sentQuery.data} maxHeight="130px" />}
        {matchesQuery.data !== undefined && <JsonView data={matchesQuery.data} maxHeight="130px" />}
        {followersQuery.data !== undefined && <JsonView data={followersQuery.data} maxHeight="130px" />}
        {followingQuery.data !== undefined && <JsonView data={followingQuery.data} maxHeight="130px" />}
      </div>
    </div>
  );
}
