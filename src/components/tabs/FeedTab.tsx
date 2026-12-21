"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Heart,
  Bookmark,
  MessageSquare,
  Lock,
  UserPlus,
  UserMinus,
  PlusCircle,
  Unlock,
  MapPin,
  Sparkles,
  CheckCircle2,
  User,
  Compass,
  Users,
  Bell,
  MessageCircle,
  ArrowLeft,
} from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

export function FeedTab() {
  const { request } = useApiClient();
  const {
    activeToken,
    selectedProfileUserId,
    setSelectedProfileUserId,
    setSelectedConversationId,
    setActiveTab,
  } = useAppStore();
  const [postText, setPostText] = useState("Looking to connect with someone genuine, grab coffee, hit the gym or talk about favorite podcasts.");
  const [contentType, setContentType] = useState<"photo" | "note" | "video">("photo");
  const [mediaUrl, setMediaUrl] = useState("https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600");
  const [isExclusive, setIsExclusive] = useState(false);
  const [unlockPrice, setUnlockPrice] = useState("199");
  const [commentText] = useState("Nice post!");
  const [profileTab, setProfileTab] = useState<"about" | "posts" | "exclusive">("about");
  const [unlockPostId, setUnlockPostId] = useState("");
  const [unlockOrderId, setUnlockOrderId] = useState("");
  const [viewMode, setViewMode] = useState<"feed" | "profile">("feed");
  const [savedPostsModal, setSavedPostsModal] = useState<Array<Record<string, unknown>> | null>(null);

  const activeExecsQuery = useQuery({
    queryKey: ["active-executives", activeToken],
    queryFn: () =>
      request<{ data?: { executives?: Array<Record<string, unknown>> } }>({
        url: "/feed/active-executives?limit=20",
      }),
    enabled: Boolean(activeToken),
  });

  const feedQuery = useQuery({
    queryKey: ["feed", activeToken],
    queryFn: () =>
      request<{ data?: { posts?: Array<Record<string, unknown>> } }>({
        url: "/feed?page=1&limit=20&feedType=all",
      }),
    enabled: Boolean(activeToken),
  });

  const createPostMut = useMutation({
    mutationFn: () =>
      request({
        method: "POST",
        url: "/posts",
        data: {
          text: postText,
          contentType,
          mediaUrl: mediaUrl || undefined,
          isExclusive,
          unlockPrice: isExclusive ? Number(unlockPrice) : 0,
          screenshotRestricted: isExclusive,
        },
      }),
    onSuccess: () => feedQuery.refetch(),
  });

  const profileQuery = useQuery({
    queryKey: ["other-profile", selectedProfileUserId, activeToken],
    queryFn: () => request<{ data?: Record<string, unknown> }>({ url: `/profiles/${selectedProfileUserId}` }),
    enabled: Boolean(activeToken && selectedProfileUserId),
  });

  const profilePostsQuery = useQuery({
    queryKey: ["other-profile-posts", selectedProfileUserId, profileTab, activeToken],
    queryFn: () =>
      request<{ data?: { posts?: Array<Record<string, unknown>> } }>({
        url: `/profiles/${selectedProfileUserId}/posts?exclusiveOnly=${profileTab === "exclusive"}&page=1&limit=20`,
      }),
    enabled: Boolean(activeToken && selectedProfileUserId && profileTab !== "about"),
  });

  const unlockedPostsQuery = useQuery({
    queryKey: ["unlocked-posts", activeToken],
    queryFn: () => request({ url: "/payments/razorpay/unlocked-posts" }),
    enabled: false,
  });

  const posts = (feedQuery.data?.data?.posts as Array<Record<string, unknown>>) || [];
  const execs = (activeExecsQuery.data?.data?.executives as Array<Record<string, unknown>>) || [];
  const profileData = (profileQuery.data?.data?.profile || profileQuery.data?.data || {}) as Record<string, unknown>;

  return (
    <div className="flex justify-center">
      {savedPostsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-4 space-y-3 shadow-2xl text-gray-900 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-purple-100 pb-2">
              <span className="text-sm font-bold text-gray-900">
                Saved Posts ({savedPostsModal.length})
              </span>
              <button
                type="button"
                onClick={() => setSavedPostsModal(null)}
                className="text-xs text-gray-500 font-semibold"
              >
                Close
              </button>
            </div>
            <div className="overflow-y-auto space-y-2.5 pr-1">
              {savedPostsModal.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-6">No saved posts yet.</p>
              ) : (
                savedPostsModal.map((p, i) => (
                  <div key={String(p.id || p._id || i)} className="rounded-2xl border border-purple-100 overflow-hidden bg-purple-50/30">
                    {Boolean(p.mediaUrl || p.previewImageUrl) && (
                      <img
                        src={String(p.mediaUrl || p.previewImageUrl)}
                        alt="Saved"
                        className="w-full h-40 object-cover"
                      />
                    )}
                    <p className="p-2.5 text-xs text-gray-800">{String(p.text || "")}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {viewMode === "feed" ? (
      <div className="w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden">
        {/* Mobile Top Bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-purple-100">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
              D
            </div>
            <span className="font-bold text-sm text-gray-900">Home Feed</span>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const res = await request<{ data?: { posts?: Array<Record<string, unknown>> } }>({
                  url: "/posts/saved?page=1&limit=20",
                });
                setSavedPostsModal(res?.data?.posts || []);
              }}
              className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-[11px] font-semibold hover:bg-amber-200"
            >
              Saved
            </button>
            <button
              type="button"
              onClick={() => feedQuery.refetch()}
              className="rounded-full bg-purple-100 text-purple-700 px-3 py-1 text-[11px] font-semibold hover:bg-purple-200"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Active Now (Executives) */}
        <div className="px-4 py-3 bg-white/80 border-b border-purple-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-800">
              Active Now{" "}
              <span className="ml-1 rounded-full bg-rose-100 text-rose-600 px-2 py-0.5 text-[10px]">
                {execs.length} live
              </span>
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {execs.length === 0 ? (
              <span className="text-[11px] text-gray-400">No active executives</span>
            ) : (
              execs.map((ex, i) => (
                <button
                  key={String(ex.userId || ex.id || ex._id || i)}
                  type="button"
                  onClick={() => {
                    const id = String(ex.userId || ex.id || ex._id || "");
                    if (id) {
                      setSelectedProfileUserId(id);
                      setViewMode("profile");
                    }
                  }}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                >
                  <div className="relative h-12 w-12 rounded-full bg-purple-200 border-2 border-purple-500 flex items-center justify-center text-xs font-bold text-purple-900">
                    {String(ex.name || "E").slice(0, 2).toUpperCase()}
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                  </div>
                  <span className="text-[11px] font-medium text-gray-700 max-w-[56px] truncate">
                    {String(ex.name || "Exec")}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Quick Create Post */}
        <div className="p-3 bg-white border-b border-purple-100 space-y-2">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-purple-600 shrink-0" />
            <input
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              placeholder="Write a post..."
              className="w-full rounded-lg border border-purple-200 bg-purple-50/40 px-2.5 py-1.5 text-xs text-gray-800 outline-none focus:border-purple-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value as typeof contentType)}
              className="rounded border border-purple-200 bg-white px-2 py-1 text-gray-700"
            >
              <option value="photo">photo</option>
              <option value="note">note</option>
              <option value="video">video</option>
            </select>
            <input
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="Media URL"
              className="flex-1 rounded border border-purple-200 px-2 py-1 text-gray-700"
            />
            <label className="flex items-center gap-1 text-gray-700">
              <input
                type="checkbox"
                checked={isExclusive}
                onChange={(e) => setIsExclusive(e.target.checked)}
              />
              ₹{unlockPrice}
            </label>
            <button
              type="button"
              disabled={!activeToken || createPostMut.isPending}
              onClick={() => createPostMut.mutate()}
              className="rounded-lg bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 font-semibold disabled:opacity-40"
            >
              Post
            </button>
          </div>
        </div>

        {/* Feed Posts */}
        <div className="p-3 space-y-3">
          {feedQuery.isLoading && <p className="text-xs text-center text-gray-500 py-4">Loading feed...</p>}
          {posts.map((post, idx) => {
            const postId = String(post.id || post._id || idx);
            const rawAuthor =
              (post.author as Record<string, unknown>) ||
              (typeof post.authorId === "object" && post.authorId !== null
                ? (post.authorId as Record<string, unknown>)
                : {});
            const authorId = String(
              rawAuthor.id || rawAuthor._id || (typeof post.authorId === "string" ? post.authorId : "")
            );
            const img = String(post.mediaUrl || post.previewImageUrl || "");
            return (
              <div key={postId} className="rounded-2xl bg-white border border-purple-100 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (authorId) {
                        setSelectedProfileUserId(authorId);
                        setViewMode("profile");
                      }
                    }}
                    className="text-left"
                  >
                    <div className="text-xs font-bold text-gray-900 hover:text-purple-700">
                      {String(rawAuthor.name || "User")}
                    </div>
                    <div className="text-[10px] text-gray-500">{String(post.authorSubtitle || "Member")}</div>
                  </button>
                  {authorId && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => request({ method: "POST", url: `/profiles/${authorId}/follow` })}
                        className="rounded-full border border-purple-200 px-2.5 py-0.5 text-[10px] font-semibold text-purple-700 hover:bg-purple-50"
                      >
                        <UserPlus className="w-3 h-3 inline mr-0.5" /> Follow
                      </button>
                      <button
                        type="button"
                        onClick={() => request({ method: "DELETE", url: `/profiles/${authorId}/follow` })}
                        className="rounded-full border border-gray-200 px-2 py-0.5 text-[10px] text-gray-500 hover:bg-gray-50"
                      >
                        <UserMinus className="w-3 h-3 inline" />
                      </button>
                    </div>
                  )}
                </div>

                {img && (
                  <div className="relative h-56 bg-gray-100">
                    <img src={img} alt="Post" className="w-full h-full object-cover" />
                    {Boolean(post.authorBadgeGoal) && (
                      <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-purple-700 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> {String(post.authorBadgeGoal)}
                      </span>
                    )}
                    {Boolean(post.distanceText) && (
                      <span className="absolute top-2 right-2 rounded-full bg-black/60 text-white px-2 py-0.5 text-[10px] flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {String(post.distanceText)}
                      </span>
                    )}
                    {Boolean(post.isLocked) && (
                      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center text-white gap-1">
                        <Lock className="w-6 h-6 text-amber-300" />
                        <span className="text-xs font-bold">Exclusive • ₹{String(post.unlockPrice || 199)}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="px-3 py-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => request({ method: "POST", url: `/posts/${postId}/like` })}
                        className="text-rose-500 hover:scale-110 transition"
                        title="Like"
                      >
                        <Heart className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          request({ method: "POST", url: `/posts/${postId}/comments`, data: { text: commentText } })
                        }
                        className="text-gray-600 hover:text-purple-600"
                        title="Comment"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => request({ method: "POST", url: `/posts/${postId}/save` })}
                        className="text-gray-600 hover:text-amber-500"
                        title="Bookmark"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-[10px] font-mono text-gray-400">{postId.slice(-6)}</span>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed">{String(post.text || "")}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Bottom Prototype Footer */}
        <div className="flex items-center justify-around border-t border-purple-100 bg-white px-2 py-2 text-[10px] font-semibold text-gray-500">
          <button type="button" onClick={() => setActiveTab("profile")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
            <User className="w-4 h-4" /> Profile
          </button>
          <button type="button" onClick={() => setActiveTab("nearby")} className="flex flex-col items-center gap-0.5 hover:text-purple-600">
            <Compass className="w-4 h-4" /> Nearby
          </button>
          <button type="button" onClick={() => setActiveTab("feed")} className="flex flex-col items-center gap-0.5 text-purple-600">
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
      ) : (
      <div className="w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-purple-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("feed")}
              className="rounded-full p-1 hover:bg-purple-50 text-gray-700"
              title="Back to Home Feed"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-sm text-gray-900">
              {String(profileData.name || "Others Profile")}
            </span>
            {Boolean(profileData.isFaceVerified) && <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />}
          </div>
          <button
            type="button"
            onClick={() => unlockedPostsQuery.refetch()}
            className="rounded-full bg-purple-100 text-purple-700 px-2.5 py-1 text-[10px] font-semibold"
          >
            Unlocked
          </button>
        </div>

        <div className="p-3 bg-white border-b border-purple-100 space-y-2.5">
          <div className="flex gap-1.5">
            <input
              value={selectedProfileUserId}
              onChange={(e) => setSelectedProfileUserId(e.target.value)}
              placeholder="Click any user in Feed or paste ID"
              className="flex-1 rounded-lg border border-purple-200 px-2.5 py-1 text-xs text-gray-800 outline-none"
            />
            <button
              type="button"
              disabled={!selectedProfileUserId}
              onClick={() => profileQuery.refetch()}
              className="rounded-lg bg-purple-100 text-purple-700 px-2.5 py-1 text-xs font-semibold"
            >
              Load
            </button>
          </div>

          {Boolean(profileData.name) && (
            <div className="flex items-center justify-around text-center py-1">
              <div>
                <div className="text-sm font-bold text-gray-900">{String(profileData.postsCount ?? 0)}</div>
                <div className="text-[10px] text-gray-500">Posts</div>
              </div>
              <div>
                <div className="text-sm font-bold text-gray-900">{String(profileData.followersCount ?? 0)}</div>
                <div className="text-[10px] text-gray-500">Followers</div>
              </div>
              <div>
                <div className="text-sm font-bold text-gray-900">{String(profileData.followingCount ?? 0)}</div>
                <div className="text-[10px] text-gray-500">Following</div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!selectedProfileUserId}
              onClick={async () => {
                const res = await request<{ data?: { conversation?: { id?: string } } }>({
                  method: "POST",
                  url: "/conversations",
                  data: { participantId: selectedProfileUserId },
                });
                if (res?.data?.conversation?.id) {
                  setSelectedConversationId(res.data.conversation.id);
                  setActiveTab("chat");
                }
              }}
              className="flex-1 rounded-full bg-purple-600 text-white py-1.5 text-xs font-semibold"
            >
              Message
            </button>
            <button
              type="button"
              disabled={!selectedProfileUserId}
              onClick={() => request({ method: "POST", url: `/profiles/${selectedProfileUserId}/follow` })}
              className="flex-1 rounded-full border border-purple-300 text-purple-700 py-1.5 text-xs font-semibold"
            >
              Follow
            </button>
          </div>

          <div className="flex gap-1.5 pt-1">
            {(["about", "posts", "exclusive"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setProfileTab(t)}
                className={`flex-1 rounded-full py-1 text-xs font-semibold capitalize ${
                  profileTab === t ? "bg-purple-600 text-white" : "bg-purple-50 text-gray-600"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 space-y-3">
          {profileTab === "about" && (
            <div className="space-y-3">
              {/* Photos Grid */}
              {Array.isArray(profileData.photos) && profileData.photos.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(profileData.photos as string[]).slice(0, 6).map((url, idx) => (
                    <img key={idx} src={url} alt="Profile" className="h-24 w-full object-cover rounded-xl" />
                  ))}
                </div>
              )}

              {/* Passions & Sparks */}
              {Array.isArray(profileData.interests) && profileData.interests.length > 0 && (
                <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-gray-800">Passions &amp; Sparks</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(profileData.interests as string[]).map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[10px] font-medium text-purple-700"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* About Me Details */}
              {Boolean(profileData.details) && (
                <div className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-gray-800">About me</div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] text-gray-600">
                    {Object.entries((profileData.details as Record<string, unknown>) || {}).map(([k, v]) =>
                      v ? (
                        <div key={k} className="rounded-lg bg-purple-50/50 px-2 py-1 capitalize">
                          <span className="font-semibold text-gray-800">{k}:</span> {String(v)}
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              )}

              {/* Location */}
              {Boolean(profileData.city) && (
                <div className="rounded-2xl bg-white border border-purple-100 p-3 flex items-center gap-2 text-xs text-gray-700">
                  <MapPin className="w-4 h-4 text-purple-600" />
                  <span>{String(profileData.city)}</span>
                </div>
              )}
            </div>
          )}

          {profileTab === "posts" && (
            <div className="space-y-2.5">
              {((profilePostsQuery.data?.data?.posts as Array<Record<string, unknown>>) || []).map((p, i) => (
                <div key={String(p.id || p._id || i)} className="rounded-2xl bg-white border border-purple-100 overflow-hidden">
                  {Boolean(p.mediaUrl) && (
                    <img src={String(p.mediaUrl)} alt="Post" className="w-full h-44 object-cover" />
                  )}
                  <p className="p-2.5 text-xs text-gray-700">{String(p.text || "")}</p>
                </div>
              ))}
            </div>
          )}

          {profileTab === "exclusive" && (
            <div className="space-y-2.5">
              {((profilePostsQuery.data?.data?.posts as Array<Record<string, unknown>>) || []).map((p, i) => {
                const pid = String(p.id || p._id || i);
                const imgUrl = String(p.mediaUrl || p.previewImageUrl || "");
                return (
                  <div key={pid} className="rounded-2xl bg-white border border-purple-100 overflow-hidden">
                    <div className="relative h-44 bg-purple-950/20">
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt="Exclusive"
                          className={`w-full h-full object-cover ${p.isLocked ? "blur-md scale-105" : ""}`}
                        />
                      )}
                      {Boolean(p.isLocked) && (
                        <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-2 text-white">
                          <Lock className="w-6 h-6 text-amber-300" />
                          <button
                            type="button"
                            onClick={async () => {
                              setUnlockPostId(pid);
                              const res = await request<{ data?: { orderId?: string } }>({
                                method: "POST",
                                url: "/payments/razorpay/post-unlock-order",
                                data: { postId: pid },
                              });
                              if (res?.data?.orderId) setUnlockOrderId(res.data.orderId);
                            }}
                            className="rounded-full bg-purple-600 hover:bg-purple-700 px-3 py-1 text-[11px] font-semibold"
                          >
                            Unlock Post for ₹{String(p.unlockPrice || 199)}
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 flex items-center justify-between text-xs text-gray-700">
                      <span className="truncate">{String(p.text || "Exclusive Photo")}</span>
                      <span className="text-[10px] font-mono text-gray-400">{pid.slice(-6)}</span>
                    </div>
                  </div>
                );
              })}

              {unlockOrderId && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
                  <div className="text-xs font-bold text-emerald-800">Razorpay Order Ready: {unlockOrderId}</div>
                  <button
                    type="button"
                    onClick={async () => {
                      await request({
                        method: "POST",
                        url: "/payments/razorpay/post-unlock-verify",
                        data: {
                          razorpay_order_id: unlockOrderId,
                          razorpay_payment_id: `pay_qa_${Date.now()}`,
                          razorpay_signature: "qa_sig",
                        },
                      });
                      setUnlockOrderId("");
                      profilePostsQuery.refetch();
                    }}
                    className="w-full rounded-full bg-emerald-600 text-white py-1.5 text-xs font-semibold"
                  >
                    Verify &amp; View Photo Now
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
