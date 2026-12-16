"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Upload,
  MapPin,
  ShieldCheck,
  Sparkles,
  LogIn,
  UserPlus,
  KeyRound,
  MessageSquareCode,
  FileBadge,
} from "lucide-react";
import { useApiClient } from "@/lib/apiClient";
import { useAppStore } from "@/store/useAppStore";
import { JsonView } from "@/components/ui/JsonView";

type AuthSubTab = "login" | "otp" | "forgot" | "signup" | "kyc" | "onboarding";

export function AuthTab() {
  const { request } = useApiClient();
  const { activeRole, sessions, setSession, activeToken, setActiveTab } = useAppStore();
  const [subTab, setSubTab] = useState<AuthSubTab>("login");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // 1A Login state
  const [loginType, setLoginType] = useState<"customer" | "executive">("customer");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(true);

  // 1B OTP state
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [otpChannel, setOtpChannel] = useState<"email" | "sms">("email");
  const [otpPurpose, setOtpPurpose] = useState<"SIGNUP" | "LOGIN" | "PASSWORD_RESET">("LOGIN");
  const [otpCode, setOtpCode] = useState("");

  // 1C Forgot Password state
  const [fpStep, setFpStep] = useState<1 | 2 | 3>(1);
  const [fpIdentifier, setFpIdentifier] = useState("");
  const [fpOtp, setFpOtp] = useState("");
  const [fpNewPassword, setFpNewPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");
  const [fpSuccessPopup, setFpSuccessPopup] = useState(false);

  // 1D Signup Wizard state (Steps 1-7 matching Figma flow)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);
  const [gender, setGender] = useState<"Man" | "Woman" | "Beyond Binary">("Woman");
  const [showGender, setShowGender] = useState(true);
  const [isExecutive, setIsExecutive] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState("15/05/1998");
  const [name, setName] = useState("Samantha Adams");
  const [email, setEmail] = useState(`qa_${Date.now()}@example.com`);
  const [phoneNumber, setPhoneNumber] = useState(`+9198${Math.floor(10000000 + Math.random() * 89999999)}`);
  const [password, setPassword] = useState("Password@123");
  const [signupOtp, setSignupOtp] = useState("");

  // Executive Full KYC Register
  const [kycCity, setKycCity] = useState("Kochi");
  const [kycAbout, setKycAbout] = useState("Friendly & outgoing");
  const [kycRate, setKycRate] = useState("500");
  const [kycDocType, setKycDocType] = useState<"Aadhaar" | "Passport" | "VoterId" | "DrivingLicense">("Aadhaar");
  const [kycDocNum, setKycDocNum] = useState("1234-5678-9012");
  const [kycFrontUrl, setKycFrontUrl] = useState("https://example.com/front.jpg");
  const [kycBackUrl, setKycBackUrl] = useState("https://example.com/back.jpg");

  // Onboarding state
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [photosList, setPhotosList] = useState<string[]>([
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600",
  ]);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [deleteIndex, setDeleteIndex] = useState("0");
  const [selfieUrl, setSelfieUrl] = useState("");
  const [city, setCity] = useState("Kochi");
  const [lat, setLat] = useState("10.8505");
  const [lng, setLng] = useState("76.2711");
  const [aboutMe, setAboutMe] = useState("Friendly & outgoing");

  const onboardingOptions = useQuery({
    queryKey: ["onboarding-options"],
    queryFn: () => request({ url: "/profile/onboarding-options" }),
    enabled: false,
  });

  const loginMut = useMutation({
    mutationFn: () => {
      const url = loginType === "customer" ? "/auth/customer/login" : "/auth/companion/login";
      const data: Record<string, unknown> = {
        identifier: loginIdentifier,
        password: loginPassword,
      };
      if (loginType === "customer") data.termsAccepted = termsAccepted;
      return request<{
        data?: {
          tokens?: { accessToken?: string; refreshToken?: string };
          user?: { id?: string; name?: string; email?: string };
        };
      }>({ method: "POST", url, data });
    },
    onSuccess: (res) => {
      const token = res?.data?.tokens?.accessToken;
      const refreshToken = res?.data?.tokens?.refreshToken;
      const user = res?.data?.user;
      if (token && user?.id) {
        setSession(activeRole, {
          accessToken: token,
          refreshToken,
          userId: user.id,
          name: user.name,
          email: user.email,
          isExecutive: loginType === "executive",
        });
        setStatusMsg(`Logged in & saved to ${activeRole}!`);
      }
    },
  });

  const signupMut = useMutation({
    mutationFn: () =>
      request<{
        data?: { tokens?: { accessToken?: string }; user?: { id?: string; name?: string; email?: string } };
      }>({
        method: "POST",
        url: "/auth/customer/signup",
        data: {
          name,
          email,
          phoneNumber,
          dateOfBirth,
          gender,
          showGender,
          lookingFor: gender === "Man" ? "Women" : "Men",
          sexualOrientation: ["Straight"],
          showOrientation: true,
          isExecutive: gender === "Woman" ? isExecutive : false,
          photos: [],
          ageConfirmed: true,
          termsAccepted: true,
          password,
          ...(signupOtp ? { otpCode: signupOtp } : {}),
        },
      }),
    onSuccess: (res) => {
      const token = res?.data?.tokens?.accessToken;
      const refreshToken = (res?.data?.tokens as { refreshToken?: string } | undefined)?.refreshToken;
      const user = res?.data?.user;
      if (token && user?.id) {
        setSession(activeRole, {
          accessToken: token,
          refreshToken,
          userId: user.id,
          name: user.name,
          email: user.email,
          isExecutive: gender === "Woman" && isExecutive,
        });
        setStatusMsg(`Signed up & saved ${activeRole} token! Continuing onboarding...`);
        setWizardStep(5);
      }
    },
  });

  const uploadAvatarMut = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append("image", file);
      return request<{ url?: string; data?: { url?: string; imageUrl?: string } }>({
        method: "POST",
        url: "/auth/upload-avatar",
        data: fd,
      });
    },
    onSuccess: (res) => {
      const url = res?.data?.imageUrl || res?.data?.url || res?.url || "";
      if (url) {
        setUploadedUrl(url);
        setPhotosList((prev) => [...prev, url].slice(0, 6));
      }
    },
  });

  const selfieMut = useMutation({
    mutationFn: (payload: File | string) => {
      if (typeof payload === "string") {
        return request({ method: "POST", url: "/profile/verify-selfie", data: { selfieUrl: payload } });
      }
      const fd = new FormData();
      fd.append("selfie", payload);
      return request({ method: "POST", url: "/profile/verify-selfie", data: fd });
    },
  });

  const activeSession = sessions[activeRole];

  return (
    <div className="flex justify-center">
      <div className="mobile-frame w-full max-w-[420px] rounded-[28px] border-4 border-[#243047] bg-[#f8f4ff] text-gray-900 shadow-2xl overflow-hidden">
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-purple-100">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
              D
            </div>
            <span className="font-bold text-sm text-gray-900">Auth &amp; Onboarding</span>
          </div>
          <span className="rounded-full bg-purple-100 text-purple-700 px-2.5 py-0.5 text-[10px] font-semibold uppercase">
            {activeRole}
          </span>
        </div>

        <div className="p-3 space-y-3">
          {statusMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 font-medium">
              {statusMsg}
            </div>
          )}

          {activeSession && (
            <div className="rounded-2xl bg-white border border-purple-200 p-2.5 flex items-center justify-between gap-2 shadow-sm">
              <div className="text-xs truncate">
                <span className="font-bold text-purple-700 mr-1.5">Active:</span>
                <span className="text-gray-900 font-semibold">{activeSession.name || activeSession.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setSession(activeRole, null)}
                className="rounded-full bg-rose-50 text-rose-600 px-2.5 py-0.5 text-[10px] font-semibold shrink-0"
              >
                Logout
              </button>
            </div>
          )}

          {/* Sub-tabs */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "login", label: "Login", icon: LogIn },
              { id: "otp", label: "OTP", icon: MessageSquareCode },
              { id: "forgot", label: "Forgot", icon: KeyRound },
              { id: "signup", label: "Signup", icon: UserPlus },
              { id: "kyc", label: "Exec KYC", icon: FileBadge },
              { id: "onboarding", label: "Photos", icon: Upload },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id as AuthSubTab)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    subTab === t.id
                      ? "bg-purple-600 text-white"
                      : "bg-white text-gray-600 border border-purple-100 hover:bg-purple-50"
                  }`}
                >
                  <Icon className="w-3 h-3" /> {t.label}
                </button>
              );
            })}
          </div>

      {/* 1A. Login */}
      {subTab === "login" && (
        <div className="rounded-2xl bg-white border border-purple-100 p-4 space-y-3 shadow-sm">
          <div className="text-center space-y-1">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-xl shadow">
              ♥
            </div>
            <h2 className="text-base font-bold text-gray-900">Log in</h2>
          </div>

          <div className="flex rounded-full bg-purple-50 p-0.5 border border-purple-100 text-[11px]">
            <button
              type="button"
              onClick={() => setLoginType("customer")}
              className={`flex-1 py-1 rounded-full font-semibold ${
                loginType === "customer" ? "bg-purple-600 text-white" : "text-gray-600"
              }`}
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => setLoginType("executive")}
              className={`flex-1 py-1 rounded-full font-semibold ${
                loginType === "executive" ? "bg-purple-600 text-white" : "text-gray-600"
              }`}
            >
              Executive
            </button>
          </div>

          <input
            value={loginIdentifier}
            onChange={(e) => setLoginIdentifier(e.target.value)}
            placeholder="Email or Mobile Number"
            className="w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 py-2 text-xs text-gray-900 outline-none focus:border-purple-500"
          />

          <input
            type="password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 py-2 text-xs text-gray-900 outline-none focus:border-purple-500"
          />

          <div className="flex items-center justify-between text-[11px]">
            <label className="flex items-center gap-1.5 text-gray-600">
              <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
              I agree to Terms &amp; Conditions
            </label>
            <button
              type="button"
              onClick={() => setSubTab("forgot")}
              className="text-purple-600 font-semibold hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="button"
            disabled={loginMut.isPending}
            onClick={() => loginMut.mutate()}
            className="w-full rounded-full bg-purple-600 hover:bg-purple-700 text-white py-2 text-xs font-bold disabled:opacity-50"
          >
            {loginMut.isPending ? "Signing in..." : "Sign In"}
          </button>

          <div className="text-center text-[11px] text-gray-500 pt-1">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => setSubTab("signup")}
              className="text-purple-600 font-bold hover:underline"
            >
              Sign up
            </button>
          </div>
        </div>
      )}

      {/* 1B. OTP Verification */}
      {subTab === "otp" && (
        <div className="qa-card max-w-lg space-y-3">
          <h2 className="text-sm font-bold text-white">OTP Verification</h2>
          <input
            value={otpIdentifier}
            onChange={(e) => setOtpIdentifier(e.target.value)}
            placeholder="Email or Phone"
            className="qa-input"
          />
          <div className="grid grid-cols-2 gap-2">
            <select value={otpChannel} onChange={(e) => setOtpChannel(e.target.value as typeof otpChannel)} className="qa-input">
              <option value="email">email</option>
              <option value="sms">sms</option>
            </select>
            <select value={otpPurpose} onChange={(e) => setOtpPurpose(e.target.value as typeof otpPurpose)} className="qa-input">
              <option value="SIGNUP">SIGNUP</option>
              <option value="LOGIN">LOGIN</option>
              <option value="PASSWORD_RESET">PASSWORD_RESET</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                request({
                  method: "POST",
                  url: "/auth/otp/request",
                  data: { identifier: otpIdentifier, channel: otpChannel, purpose: otpPurpose },
                })
              }
              className="qa-btn qa-btn-primary flex-1"
            >
              POST /auth/otp/request
            </button>
            <button
              type="button"
              onClick={() =>
                request({
                  method: "POST",
                  url: "/auth/otp/resend",
                  data: { identifier: otpIdentifier, purpose: otpPurpose },
                })
              }
              className="qa-btn qa-btn-secondary flex-1"
            >
              POST /auth/otp/resend
            </button>
          </div>
          <div className="flex gap-2 pt-2 border-t border-[#243047]">
            <input
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="6-digit OTP code"
              className="qa-input"
            />
            <button
              type="button"
              onClick={() =>
                request({
                  method: "POST",
                  url: "/auth/otp/verify",
                  data: { identifier: otpIdentifier, code: otpCode, purpose: otpPurpose },
                })
              }
              className="qa-btn qa-btn-emerald shrink-0"
            >
              Verify OTP
            </button>
          </div>
        </div>
      )}

      {/* 1C. Forgot Password */}
      {subTab === "forgot" && (
        <div className="qa-card max-w-lg space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Forgot Password (Step {fpStep}/3)</h2>
            <div className="flex gap-1">
              {[1, 2, 3].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFpStep(s as 1 | 2 | 3)}
                  className={`px-2 py-0.5 rounded text-xs ${fpStep === s ? "bg-rose-600 text-white" : "bg-[#080c14] text-gray-400"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {fpStep === 1 && (
            <div className="space-y-2">
              <input
                value={fpIdentifier}
                onChange={(e) => setFpIdentifier(e.target.value)}
                placeholder="Email or Phone"
                className="qa-input"
              />
              <button
                type="button"
                onClick={async () => {
                  await request({ method: "POST", url: "/auth/password/forgot", data: { identifier: fpIdentifier } });
                  setFpStep(2);
                }}
                className="qa-btn qa-btn-primary w-full"
              >
                Send Reset OTP (POST /auth/password/forgot)
              </button>
            </div>
          )}

          {fpStep === 2 && (
            <div className="space-y-2">
              <input value={fpOtp} onChange={(e) => setFpOtp(e.target.value)} placeholder="6-digit OTP" className="qa-input" />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await request({
                      method: "POST",
                      url: "/auth/otp/verify",
                      data: { identifier: fpIdentifier, code: fpOtp, purpose: "PASSWORD_RESET" },
                    });
                    setFpStep(3);
                  }}
                  className="qa-btn qa-btn-emerald flex-1"
                >
                  Verify OTP
                </button>
                <button
                  type="button"
                  onClick={() =>
                    request({
                      method: "POST",
                      url: "/auth/otp/resend",
                      data: { identifier: fpIdentifier, purpose: "PASSWORD_RESET" },
                    })
                  }
                  className="qa-btn qa-btn-secondary"
                >
                  Resend
                </button>
              </div>
            </div>
          )}

          {fpStep === 3 && (
            <div className="space-y-2">
              <input
                type="password"
                value={fpNewPassword}
                onChange={(e) => setFpNewPassword(e.target.value)}
                placeholder="New Password"
                className="qa-input"
              />
              <input
                type="password"
                value={fpConfirmPassword}
                onChange={(e) => setFpConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                className="qa-input"
              />
              <button
                type="button"
                onClick={async () => {
                  await request({
                    method: "POST",
                    url: "/auth/password/reset",
                    data: {
                      identifier: fpIdentifier,
                      otpCode: fpOtp,
                      newPassword: fpNewPassword,
                      confirmPassword: fpConfirmPassword,
                    },
                  });
                  setFpSuccessPopup(true);
                }}
                className="qa-btn qa-btn-primary w-full"
              >
                Reset Password (POST /auth/password/reset)
              </button>
            </div>
          )}

          {fpSuccessPopup && (
            <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs space-y-2">
              <div className="font-bold text-emerald-300">Password Changed!</div>
              <button
                type="button"
                onClick={() => {
                  setFpSuccessPopup(false);
                  setSubTab("login");
                }}
                className="qa-btn qa-btn-emerald text-xs"
              >
                Continue to Login
              </button>
            </div>
          )}
        </div>
      )}

      {/* 1D. Unified Signup Wizard */}
      {subTab === "signup" && (
        <div className="qa-card max-w-lg space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Signup & Onboarding Wizard (Step {wizardStep}/7)</h2>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setWizardStep(s as 1 | 2 | 3 | 4 | 5 | 6 | 7)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    wizardStep === s ? "bg-purple-600 text-white" : "bg-purple-100 text-purple-700"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {wizardStep === 1 && (
            <div className="space-y-3">
              <div className="text-sm font-bold text-gray-900">What&apos;s your gender?</div>
              <div className="space-y-2">
                {(["Man", "Woman", "Beyond Binary"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGender(g);
                      if (g !== "Woman") setIsExecutive(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      gender === g
                        ? "border-purple-600 bg-purple-50 text-purple-900"
                        : "border-purple-100 bg-white text-gray-700 hover:bg-purple-50/40"
                    }`}
                  >
                    <span>{g}</span>
                    <span
                      className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                        gender === g ? "border-purple-600" : "border-gray-300"
                      }`}
                    >
                      {gender === g && <span className="h-2 w-2 rounded-full bg-purple-600" />}
                    </span>
                  </button>
                ))}
              </div>
              <label
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                  gender === "Woman"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-gray-100 bg-gray-50 text-gray-400"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={gender !== "Woman"}
                  checked={isExecutive}
                  onChange={(e) => setIsExecutive(e.target.checked)}
                />
                Switch to Executive Sign up (Female only)
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <input type="checkbox" checked={showGender} onChange={(e) => setShowGender(e.target.checked)} />
                Show gender on profile
              </label>
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="w-full rounded-full bg-purple-600 hover:bg-purple-700 text-white py-2 text-xs font-bold"
              >
                Next →
              </button>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-gray-300">Your b-day? (DD/MM/YYYY)</div>
              <input value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="qa-input" />
              <button type="button" onClick={() => setWizardStep(3)} className="qa-btn qa-btn-primary w-full">
                Next: First Name
              </button>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-gray-300">What&apos;s your first name?</div>
              <input value={name} onChange={(e) => setName(e.target.value)} className="qa-input" />
              <button type="button" onClick={() => setWizardStep(4)} className="qa-btn qa-btn-primary w-full">
                Let&apos;s Go → Credentials
              </button>
            </div>
          )}

          {wizardStep === 4 && (
            <div className="space-y-2.5">
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="qa-input" />
              <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Phone" className="qa-input" />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="qa-input" />
              <input value={signupOtp} onChange={(e) => setSignupOtp(e.target.value)} placeholder="Optional OTP Code" className="qa-input" />
              <button
                type="button"
                disabled={signupMut.isPending}
                onClick={() => signupMut.mutate()}
                className="qa-btn qa-btn-emerald w-full"
              >
                {signupMut.isPending ? "Signing up..." : `Submit Signup (${activeRole}) → Photos`}
              </button>
            </div>
          )}

          {wizardStep === 5 && (
            <div className="space-y-3">
              <div>
                <div className="text-sm font-bold text-gray-900">Time to put a face to the name</div>
                <div className="text-[11px] text-gray-500">Add up to 6 photos for your profile.</div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const photoUrl = photosList[idx];
                  return (
                    <div
                      key={idx}
                      className="relative aspect-[3/4] rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/50 overflow-hidden flex items-center justify-center"
                    >
                      {photoUrl ? (
                        <>
                          <img src={photoUrl} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setPhotosList((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 text-white text-[10px] flex items-center justify-center"
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-purple-100/50">
                          <span className="h-7 w-7 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center text-base font-bold">
                            +
                          </span>
                          <span className="text-[10px] text-gray-400 mt-1">{idx + 1}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) uploadAvatarMut.mutate(f);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!activeToken || uploadAvatarMut.isPending}
                onClick={async () => {
                  await request({ method: "PUT", url: "/profile/photos", data: { photos: photosList } });
                  setWizardStep(6);
                }}
                className="w-full rounded-full bg-purple-600 hover:bg-purple-700 text-white py-2 text-xs font-bold disabled:opacity-40"
              >
                {uploadAvatarMut.isPending ? "Uploading..." : "Save Photos (PUT /profile/photos) → Location"}
              </button>
            </div>
          )}

          {wizardStep === 6 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-gray-300">Now, can we get your location?</div>
              <div className="grid grid-cols-3 gap-2">
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="qa-input" />
                <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Lat" className="qa-input" />
                <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Lng" className="qa-input" />
              </div>
              <button
                type="button"
                disabled={!activeToken}
                onClick={async () => {
                  await request({
                    method: "PUT",
                    url: "/profile/location",
                    data: { city, latitude: Number(lat), longitude: Number(lng) },
                  });
                  setWizardStep(7);
                }}
                className="qa-btn qa-btn-primary w-full"
              >
                Allow Location (PUT /profile/location) → Preferences
              </button>
            </div>
          )}

          {wizardStep === 7 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-gray-300">
                What are you looking for? / Who are you interested in? / Sexual orientation
              </div>
              <button
                type="button"
                onClick={() => onboardingOptions.refetch()}
                className="qa-btn qa-btn-secondary w-full text-xs"
              >
                Load Options (GET /profile/onboarding-options)
              </button>
              <button
                type="button"
                disabled={!activeToken}
                onClick={async () => {
                  await request({
                    method: "PUT",
                    url: "/profile/preferences",
                    data: {
                      lookingFor: gender === "Man" ? "Women" : "Men",
                      whatBringsYou: ["Long-term"],
                      interests: ["Travel", "Music", "Coffee"],
                      sexualOrientation: ["Straight"],
                      showOrientation: true,
                    },
                  });
                  setActiveTab("feed");
                }}
                className="qa-btn qa-btn-emerald w-full"
              >
                Save Preferences & Go to Home Feed
              </button>
            </div>
          )}
        </div>
      )}

      {/* 1D. Executive Full KYC Register */}
      {subTab === "kyc" && (
        <div className="qa-card max-w-xl space-y-3">
          <h2 className="text-sm font-bold text-white">Executive Full KYC Register (POST /auth/companion/register)</h2>
          <div className="grid grid-cols-2 gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="qa-input" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="qa-input" />
            <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Phone" className="qa-input" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="qa-input" />
            <input value={kycCity} onChange={(e) => setKycCity(e.target.value)} placeholder="City" className="qa-input" />
            <input value={kycRate} onChange={(e) => setKycRate(e.target.value)} placeholder="Hourly Rate" className="qa-input" />
            <select value={kycDocType} onChange={(e) => setKycDocType(e.target.value as typeof kycDocType)} className="qa-input">
              <option value="Aadhaar">Aadhaar</option>
              <option value="Passport">Passport</option>
              <option value="VoterId">VoterId</option>
              <option value="DrivingLicense">DrivingLicense</option>
            </select>
            <input value={kycDocNum} onChange={(e) => setKycDocNum(e.target.value)} placeholder="Document Number" className="qa-input" />
            <input value={kycFrontUrl} onChange={(e) => setKycFrontUrl(e.target.value)} placeholder="Front URL" className="qa-input" />
            <input value={kycBackUrl} onChange={(e) => setKycBackUrl(e.target.value)} placeholder="Back URL" className="qa-input" />
          </div>
          <input value={kycAbout} onChange={(e) => setKycAbout(e.target.value)} placeholder="About Me" className="qa-input" />
          <button
            type="button"
            onClick={() =>
              request({
                method: "POST",
                url: "/auth/companion/register",
                data: {
                  name,
                  email,
                  phoneNumber,
                  password,
                  gender: "Woman",
                  city: kycCity,
                  aboutMe: kycAbout,
                  hourlyRate: Number(kycRate),
                  languages: ["English", "Malayalam"],
                  topics: ["Relationships", "Travel"],
                  services: ["Chat", "Audio", "Video"],
                  callTypes: ["voice", "video"],
                  idDocumentType: kycDocType,
                  documentNumber: kycDocNum,
                  documentFrontUrl: kycFrontUrl,
                  documentBackUrl: kycBackUrl,
                },
              })
            }
            className="qa-btn qa-btn-primary w-full"
          >
            Register Executive KYC
          </button>
        </div>
      )}

      {/* Onboarding & Photos */}
      {subTab === "onboarding" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="qa-card space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-amber-400" /> Avatar, 6-Photo Gallery & Selfie
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAvatarMut.mutate(f);
                }}
                className="text-xs text-gray-300"
              />
              {uploadedUrl && <span className="text-[11px] text-emerald-400 truncate">{uploadedUrl}</span>}
            </div>
            <div className="flex gap-2">
              <input value={newPhotoUrl} onChange={(e) => setNewPhotoUrl(e.target.value)} placeholder="Photo URL to add" className="qa-input" />
              <button
                type="button"
                disabled={!activeToken || !newPhotoUrl}
                onClick={() => request({ method: "POST", url: "/profile/photos", data: { photoUrl: newPhotoUrl } })}
                className="qa-btn qa-btn-secondary shrink-0"
              >
                POST /profile/photos
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!activeToken}
                onClick={() => request({ method: "PUT", url: "/profile/photos", data: { photos: photosList } })}
                className="qa-btn qa-btn-secondary"
              >
                PUT /profile/photos ({photosList.length})
              </button>
              <input value={deleteIndex} onChange={(e) => setDeleteIndex(e.target.value)} className="qa-input w-16" placeholder="Idx" />
              <button
                type="button"
                disabled={!activeToken}
                onClick={() => request({ method: "DELETE", url: `/profile/photos/${deleteIndex}` })}
                className="qa-btn qa-btn-secondary text-rose-300"
              >
                DELETE /profile/photos/:index
              </button>
            </div>
            <div className="pt-2 border-t border-[#243047] flex flex-wrap items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <input value={selfieUrl} onChange={(e) => setSelfieUrl(e.target.value)} placeholder="Selfie URL" className="qa-input flex-1" />
              <button
                type="button"
                disabled={!activeToken || !selfieUrl}
                onClick={() => selfieMut.mutate(selfieUrl)}
                className="qa-btn qa-btn-secondary"
              >
                Verify URL
              </button>
            </div>
          </div>

          <div className="qa-card space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" /> Location, Preferences & Switch Role
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="qa-input" />
              <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Lat" className="qa-input" />
              <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Lng" className="qa-input" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!activeToken}
                onClick={() =>
                  request({
                    method: "PUT",
                    url: "/profile/location",
                    data: { city, latitude: Number(lat), longitude: Number(lng) },
                  })
                }
                className="qa-btn qa-btn-secondary"
              >
                PUT /profile/location
              </button>
              <button type="button" onClick={() => onboardingOptions.refetch()} className="qa-btn qa-btn-secondary">
                GET /profile/onboarding-options
              </button>
              <button
                type="button"
                disabled={!activeToken}
                onClick={() =>
                  request({
                    method: "PUT",
                    url: "/profile/preferences",
                    data: {
                      lookingFor: "Everyone",
                      whatBringsYou: "Long-term",
                      interests: ["Travel", "Music", "Coffee"],
                      sexualOrientation: ["Straight"],
                      showOrientation: true,
                    },
                  })
                }
                className="qa-btn qa-btn-secondary"
              >
                PUT /profile/preferences
              </button>
            </div>
            <div className="pt-2 border-t border-[#243047] flex gap-2">
              <input value={aboutMe} onChange={(e) => setAboutMe(e.target.value)} placeholder="About me" className="qa-input flex-1" />
              <button
                type="button"
                disabled={!activeToken}
                onClick={() =>
                  request({
                    method: "POST",
                    url: "/profile/switch-to-executive",
                    data: { gender: "Woman", city, aboutMe },
                  })
                }
                className="qa-btn qa-btn-primary shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" /> Switch to Executive
              </button>
            </div>
            {onboardingOptions.data !== undefined && <JsonView data={onboardingOptions.data} maxHeight="120px" />}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
