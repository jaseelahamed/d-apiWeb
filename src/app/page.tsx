"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, Home, Compass, Heart, Bell, MessageSquare, UserCog, Gift } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useSocketManager } from "@/lib/socketClient";
import { TopEnvBar } from "@/components/layout/TopEnvBar";
import { InspectorDrawer } from "@/components/layout/InspectorDrawer";
import { AuthTab } from "@/components/tabs/AuthTab";
import { FeedTab } from "@/components/tabs/FeedTab";
import { NearbyTab } from "@/components/tabs/NearbyTab";
import { LikesTab } from "@/components/tabs/LikesTab";
import { NotificationsTab } from "@/components/tabs/NotificationsTab";
import { ChatCallsTab } from "@/components/tabs/ChatCallsTab";
import { ProfileSupportTab } from "@/components/tabs/ProfileSupportTab";
import { AppTab } from "@/types/api";

const TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "auth", label: "1. Auth & Onboarding", icon: KeyRound },
  { id: "feed", label: "2. Feed & Profiles", icon: Home },
  { id: "nearby", label: "3. Nearby & Invites", icon: Compass },
  { id: "likes", label: "4. Liked You & Follow", icon: Heart },
  { id: "notifications", label: "5. Notifications", icon: Bell },
  { id: "chat", label: "6. Chat & Calls", icon: MessageSquare },
  { id: "profile", label: "7. Profile & Support", icon: UserCog },
];

export default function HomePage() {
  const { activeTab, setActiveTab, lastSocketEvent } = useAppStore();
  const [newBonus, setNewBonus] = useState<{
    name?: string;
    description?: string;
    rewardAmountInr?: number;
    endDate?: string;
  } | null>(null);
  useSocketManager();

  useEffect(() => {
    if (lastSocketEvent?.event === "bonus:new" && lastSocketEvent.payload) {
      setNewBonus(lastSocketEvent.payload as typeof newBonus);
    }
  }, [lastSocketEvent]);

  return (
    <div className="min-h-screen flex flex-col">
      {newBonus && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center space-y-3 shadow-2xl text-gray-900">
            <div className="mx-auto h-11 w-11 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <Gift className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">
              New Bonus: {newBonus.name || "Special Reward"}!
            </h3>
            {newBonus.description && <p className="text-xs text-gray-600">{newBonus.description}</p>}
            {newBonus.rewardAmountInr !== undefined && (
              <div className="rounded-xl bg-emerald-50 text-emerald-700 py-1.5 text-sm font-bold">
                Reward: ₹{newBonus.rewardAmountInr}
              </div>
            )}
            <button
              type="button"
              onClick={() => setNewBonus(null)}
              className="w-full rounded-full bg-purple-600 text-white py-2 text-xs font-bold"
            >
              Got It!
            </button>
          </div>
        </div>
      )}
      <TopEnvBar />

      <div className="flex flex-1 flex-col lg:flex-row">
        <main className="flex-1 min-w-0 p-4 space-y-4">
          {/* Tab Navigation */}
          <nav className="flex flex-wrap gap-1.5 border-b border-[#243047] pb-3">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-rose-600 text-white shadow-sm"
                      : "bg-[#111827] text-gray-400 hover:text-white border border-[#243047]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Tab Content */}
          <div>
            {activeTab === "auth" && <AuthTab />}
            {activeTab === "feed" && <FeedTab />}
            {activeTab === "nearby" && <NearbyTab />}
            {activeTab === "likes" && <LikesTab />}
            {activeTab === "notifications" && <NotificationsTab />}
            {activeTab === "chat" && <ChatCallsTab />}
            {activeTab === "profile" && <ProfileSupportTab />}
          </div>
        </main>

        <InspectorDrawer />
      </div>
    </div>
  );
}
