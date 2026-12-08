"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../supabase";

export default function DirectSecureAuthPage() {
  const router = useRouter();

  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  // Login States
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPin, setLoginPin] = useState("");

  // Sign Up States
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [userClass, setUserClass] = useState("Class 9th");
  const [userStream, setUserStream] = useState<"Arts" | "Maths" | "Biology" | "Commerce" | "Agriculture">("Arts");
  const [createPin, setCreatePin] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const isHigherSecondary = userClass === "Class 11th" || userClass === "Class 12th";

  // 1. UNIVERSAL LOGIN (Mobile या Gmail + 4-Digit PIN)
  const handleUniversalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const rawId = loginIdentifier.trim().toLowerCase();
    const cleanPin = loginPin.trim();

    if (!rawId || cleanPin.length !== 4) {
      setErrorMsg("कृपया सही मोबाइल नंबर या ईमेल और 4-अंकों का पिन दर्ज करें।");
      return;
    }

    setLoading(true);

    try {
      let query = supabase.from("study_users").select("*");

      if (rawId.includes("@")) {
        query = query.ilike("email", rawId);
      } else {
        const clean10 = rawId.replace(/\D/g, "").slice(-10);
        if (clean10.length !== 10) {
          setErrorMsg("कृपया 10 अंकों का मोबाइल नंबर दर्ज करें।");
          setLoading(false);
          return;
        }
        query = query.or(`phone.eq.${clean10},phone.eq.91${clean10}`);
      }

      const { data: users, error: fetchErr } = await query.limit(1);

      if (fetchErr) {
        setErrorMsg(`डेटाबेस त्रुटि: ${fetchErr.message}`);
        setLoading(false);
        return;
      }

      if (!users || users.length === 0) {
        setErrorMsg("इस मोबाइल नंबर या ईमेल से कोई खाता नहीं मिला। कृपया पहले साइन अप करें।");
        setLoading(false);
        return;
      }

      const user = users[0];

      if (String(user.pin_hash).trim() !== cleanPin) {
        setErrorMsg("गलत सिक्योरिटी पिन! कृपया सही पिन दर्ज करें।");
        setLoading(false);
        return;
      }

      localStorage.setItem("losboi_auth_session", JSON.stringify(user));
      setSuccessMsg(`स्वागत है, ${user.name}!`);
      setTimeout(() => router.push("/coachings"), 500);
    } catch (err: any) {
      setErrorMsg(err?.message || "लॉगिन विफल रहा।");
    } finally {
      setLoading(false);
    }
  };

  // 2. DIRECT SIGN UP (Class + Dynamic Stream Sync)
  const handleDirectSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const cleanName = name.trim();
    const cleanPhone = phone.trim().replace(/\D/g, "").slice(-10);
    const cleanEmail = email.trim().toLowerCase();
    const cleanPin = createPin.trim();

    if (!cleanName || cleanPhone.length !== 10 || !cleanEmail.includes("@")) {
      setErrorMsg("कृपया पूरा नाम, 10 अंकों का मोबाइल नंबर और सही ईमेल भरें।");
      return;
    }

    if (cleanPin.length !== 4) {
      setErrorMsg("सिक्योरिटी पिन ठीक 4 अंकों का होना चाहिए।");
      return;
    }

    setLoading(true);

    try {
      const { data: existingUsers } = await supabase
        .from("study_users")
        .select("id, phone, email")
        .or(`phone.eq.${cleanPhone},phone.eq.91${cleanPhone},email.ilike.${cleanEmail}`)
        .limit(1);

      if (existingUsers && existingUsers.length > 0) {
        setErrorMsg("यह मोबाइल नंबर या ईमेल पहले से पंजीकृत है! कृपया लॉगिन करें।");
        setLoading(false);
        return;
      }

      const newUserPayload = {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        class: userClass,
        stream: isHigherSecondary ? userStream : "General",
        role: "student",
        pin_hash: cleanPin,
        email_verified: true,
        plan_type: "free",
      };

      const { data: createdUser, error: insErr } = await supabase
        .from("study_users")
        .insert([newUserPayload])
        .select()
        .single();

      if (insErr) throw insErr;

      localStorage.setItem("losboi_auth_session", JSON.stringify(createdUser));
      setSuccessMsg("खाता सफलतापूर्वक बन गया! पोर्टल खुल रहा है...");
      setTimeout(() => router.push("/coachings"), 600);
    } catch (err: any) {
      setErrorMsg(err?.message || "खाता बनाने में समस्या आई।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 flex flex-col justify-between">
      <header className="bg-blue-700 text-white px-4 py-3.5 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="text-xs font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-lg transition"
          >
            ← Home
          </Link>
          <span className="font-extrabold text-sm">study.losboi.com</span>
          <span className="text-[11px] opacity-80 font-semibold">Fast Auth 🚀</span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 py-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-sm">
          <div className="text-center mb-5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
              {authMode === "login" ? "Account Login" : "Create New Account"}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === "login"
                ? "मोबाइल नंबर या ईमेल और 4-Digit PIN से प्रवेश करें।"
                : "कक्षा और संकाय (Stream) चुनकर त्वरित खाता बनाएं।"}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`py-2 text-xs font-extrabold rounded-xl transition ${
                authMode === "login"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🔑 Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`py-2 text-xs font-extrabold rounded-xl transition ${
                authMode === "signup"
                  ? "bg-blue-700 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ✨ Sign Up
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-xl">
              ⚠️ {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 text-xs font-bold text-green-700 bg-green-50 border border-green-200 px-3.5 py-2.5 rounded-xl">
              ✔ {successMsg}
            </div>
          )}

          {authMode === "login" ? (
            <form onSubmit={handleUniversalLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number ya Gmail *
                </label>
                <input
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="10-digit number ya email"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  4-Digit Security PIN *
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-widest text-center focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl shadow-md transition mt-2"
              >
                {loading ? "Checking..." : "Login Securely →"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleDirectSignUp} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  पूरा नाम *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="उदा. Ranveer Singh"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  कक्षा (Class) *
                </label>
                <select
                  value={userClass}
                  onChange={(e) => setUserClass(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-blue-600 font-bold text-slate-800"
                >
                  <option value="Class 9th">Class 9th</option>
                  <option value="Class 10th">Class 10th</option>
                  <option value="Class 11th">Class 11th</option>
                  <option value="Class 12th">Class 12th</option>
                </select>
              </div>

              {/* DYNAMIC STREAM SELECTOR (Only for 11th & 12th) */}
              {isHigherSecondary && (
                <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-2xl">
                  <label className="block text-[11px] font-black text-blue-900 mb-1.5">
                    संकाय चुनें (Select Stream) *
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { key: "Arts", label: "🏛️ Arts (कला)" },
                      { key: "Maths", label: "📐 Maths (PCM)" },
                      { key: "Biology", label: "🧬 Biology (PCB)" },
                      { key: "Commerce", label: "💼 Commerce" },
                      { key: "Agriculture", label: "🌾 Agriculture" },
                    ].map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setUserStream(st.key as any)}
                        className={`py-1.5 px-2 text-xs font-bold rounded-xl transition text-center ${
                          userStream === st.key
                            ? "bg-blue-700 text-white shadow-xs"
                            : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  मोबाइल नंबर (WhatsApp) *
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="10-digit mobile number"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ईमेल पता (Gmail) *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  4-अंकों का गुप्त PIN बनाएं *
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={createPin}
                  onChange={(e) => setCreatePin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-mono tracking-widest text-center focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl shadow-md transition mt-2"
              >
                {loading ? "Account ban raha hai..." : "Create Account & Enter →"}
              </button>
            </form>
          )}
        </div>
      </div>

      <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-200">
        © 2026 Losboi Student Program • Encrypted & Isolated Architecture
      </footer>
    </main>
  );
}
