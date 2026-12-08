"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

interface UserSession {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: string;
  class: string;
}

export default function HomePage() {
  const [session, setSession] = useState<UserSession | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("losboi_auth_session");
      if (saved) {
        setSession(JSON.parse(saved));
      }
    } catch {
      // storage fallback
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("losboi_auth_session");
    localStorage.removeItem("losboi_admin_coaching");
    setSession(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-slate-100 flex flex-col justify-between">
      {/* Top Header */}
      <header className="w-full max-w-2xl mx-auto px-4 py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="bg-blue-700 text-white font-extrabold text-sm px-2.5 py-1 rounded-lg">
            LB
          </span>
          <span className="font-bold text-slate-900 text-sm">
            study.losboi.com
          </span>
        </div>

        <div className="flex items-center gap-2">
          {session ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-blue-800 bg-blue-100 px-3 py-1.5 rounded-full">
                👤 {session.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-bold text-slate-500 hover:text-red-600 bg-white border border-slate-200 px-2.5 py-1.5 rounded-full"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="text-xs font-bold text-slate-700 hover:text-blue-700 bg-white border border-slate-200 px-3.5 py-1.5 rounded-full transition shadow-xs"
            >
              🔐 Login / Sign Up
            </Link>
          )}

          <a
            href="https://losboi.com"
            className="text-xs font-semibold text-slate-500 hover:text-blue-700 border border-slate-200 bg-white px-2.5 py-1.5 rounded-full transition"
          >
            Losboi ↗
          </a>
        </div>
      </header>

      {/* Main Welcome Card */}
      <section className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-sm p-7 text-center">
          <div className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-3.5 py-1 rounded-full mb-4">
            📚 Smart Digital Notes Portal
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            Welcome to{" "}
            <span className="text-blue-700">Losboi Student Program</span>
          </h1>

          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Coaching चुनें और सभी subjects के systematic digital notes, official books और previous papers सुरक्षित रूप से पढ़ें।
          </p>

          {/* Action Area */}
          <div className="mt-7 flex flex-col gap-3">
            {session ? (
              <Link
                href="/coachings"
                className="w-full inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white font-bold text-base py-3.5 px-6 rounded-2xl shadow-md shadow-blue-700/20 transition"
              >
                <span>🏫 View Connected Coachings</span>
                <span>→</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white font-bold text-base py-3.5 px-6 rounded-2xl shadow-md shadow-blue-700/20 transition"
                >
                  <span>🔐 Login with Mobile / Gmail & PIN</span>
                  <span>→</span>
                </Link>

                <Link
                  href="/coachings"
                  className="w-full inline-flex items-center justify-center text-xs font-bold text-slate-600 hover:text-blue-700 bg-slate-50 border border-slate-200 py-2.5 px-4 rounded-xl transition"
                >
                  Direct Explore Coachings (Guest) →
                </Link>
              </>
            )}
          </div>

          {/* Bottom 3 Highlights */}
          <div className="mt-7 pt-5 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-sm font-extrabold text-slate-800">Notes</p>
              <p className="text-[11px] text-slate-500">Chapter-wise</p>
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-800">Papers</p>
              <p className="text-[11px] text-slate-500">Previous Year</p>
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-800">Books</p>
              <p className="text-[11px] text-slate-500">Official Govt</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-200">
        © 2026 Losboi Student Program • study.losboi.com
      </footer>
    </main>
  );
}
