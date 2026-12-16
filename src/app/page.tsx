"use client";

import React from "react";
import { KeyRound, Home, Compass, Heart, Bell, MessageSquare, UserCog } from "lucide-react";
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
  const { activeTab, setActiveTab } = useAppStore();
  useSocketManager();

  return (
    <div className="min-h-screen flex flex-col">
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
