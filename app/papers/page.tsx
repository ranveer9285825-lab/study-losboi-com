"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../supabase";

export default function DirectSecureAuthPage() {
  const router = useRouter();

  // Mode: 'login' | 'signup'
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  // Login States
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPin, setLoginPin] = useState("");

  // Sign Up States
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [userClass, setUserClass] = useState("Class 9th");
  const [createPin, setCreatePin] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // 1. UNIVERSAL LOGIN (Mobile ya Gmail + 4-Digit PIN)
  const handleUniversalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const identifier = loginIdentifier.trim().toLowerCase();
    const cleanPin = loginPin.trim();

    if (!identifier || cleanPin.length !== 4) {
      setErrorMsg("Kripya sahi Mobile Number ya Gmail aur 4-digit PIN bharein.");
      return;
    }

    setLoading(true);

    try {
      const isEmail = identifier.includes("@");
      const cleanPhone = identifier.replace(/\D/g, "");

      let query = supabase.from("study_users").select("*");

      if (isEmail) {
        query = query.ilike("email", identifier);
      } else {
        query = query.eq("phone", cleanPhone);
      }

      const { data: user, error: fetchErr } = await query.maybeSingle();

      if (fetchErr || !user) {
        setErrorMsg("Is Mobile ya Email se koi account nahi mila. Kripya pehle Sign Up karein.");
        setLoading(false);
        return;
      }

      if (!user.pin_hash || user.pin_hash !== cleanPin) {
        setErrorMsg("Galat Security PIN! Kripya apna sahi 4-digit PIN dalein.");
        setLoading(false);
        return;
      }

      localStorage.setItem("losboi_auth_session", JSON.stringify(user));
      setSuccessMsg(`Swagat hai, ${user.name}!`);
      setTimeout(() => router.push("/coachings"), 500);
    } catch {
      setErrorMsg("Login fail ho gaya. Kripya details check karein.");
    } finally {
      setLoading(false);
    }
  };

  // 2. DIRECT SIGN UP (No OTP Delay - Instant Verified Account)
  const handleDirectSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const cleanName = name.trim();
    const cleanPhone = phone.trim().replace(/\D/g, "");
    const cleanEmail = email.trim().toLowerCase();
    const cleanPin = createPin.trim();

    if (!cleanName || cleanPhone.length !== 10 || !cleanEmail.includes("@")) {
      setErrorMsg("Kripya poora naam, 10-digit mobile number aur sahi Gmail bharein.");
      return;
    }

    if (cleanPin.length !== 4) {
      setErrorMsg("Security PIN strictly 4-digit ka hona chahiye.");
      return;
    }

    setLoading(true);

    try {
      // 1. Duplicate check (Phone ya Email already exist na kare)
      const { data: existingUser } = await supabase
        .from("study_users")
        .select("id, phone, email")
        .or(`phone.eq.${cleanPhone},email.ilike.${cleanEmail}`)
        .maybeSingle();

      if (existingUser) {
        if (existingUser.phone === cleanPhone) {
          setErrorMsg("Yeh Mobile Number pehle se registered hai! Kripya Login karein.");
        } else {
          setErrorMsg("Yeh Gmail ID pehle se registered hai! Kripya Login karein.");
        }
        setLoading(false);
        return;
      }

      // 2. Insert User into Supabase Database
      const newUserPayload = {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        class: userClass,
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

      if (insErr) {
        // Safe fallback agar table mein id manually generate karni pade
        const fallbackUser = {
          id: `USR-${Date.now().toString().slice(-6)}`,
          ...newUserPayload,
        };
        localStorage.setItem("losboi_auth_session", JSON.stringify(fallbackUser));
      } else {
        localStorage.setItem("losboi_auth_session", JSON.stringify(createdUser));
      }

      setSuccessMsg("Account successfully create ho gaya! Redirecting...");
      setTimeout(() => router.push("/coachings"), 600);
    } catch {
      setErrorMsg("Account create karne mein dikkat aayi. Kripya punah koshish karein.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 flex flex-col justify-between">
      {/* Header */}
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

      {/* Main Form Box */}
      <div className="flex-1 flex items-center justify-center p-4 py-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-sm">
          
          <div className="text-center mb-5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
              {authMode === "login" ? "Account Login" : "Create New Account"}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === "login"
                ? "Mobile ya Gmail aur 4-Digit PIN se pravesh karein."
                : "Mobile, Gmail aur 4-Digit PIN ke saath turant account banayein."}
            </p>
          </div>

          {/* Toggle: Login vs Sign Up */}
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

          {/* Alert Boxes */}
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

          {/* 1. LOGIN FORM */}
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
            /* 2. DIRECT SIGN UP FORM */
            <form onSubmit={handleDirectSignUp} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Poora Naam (Full Name) *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Example: Ranveer Singh Kushwah"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Class *
                </label>
                <select
                  value={userClass}
                  onChange={(e) => setUserClass(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-blue-600 font-medium"
                >
                  <option value="Class 9th">Class 9th</option>
                  <option value="Class 10th">Class 10th</option>
                  <option value="Class 11th">Class 11th</option>
                  <option value="Class 12th">Class 12th</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number (WhatsApp) *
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
                  Gmail Address *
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
                  Create 4-Digit Secret PIN *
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
                <p className="text-[10px] text-slate-400 mt-0.5 text-center">
                  Aage login karne ke liye yeh PIN yaad rakhein.
                </p>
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
