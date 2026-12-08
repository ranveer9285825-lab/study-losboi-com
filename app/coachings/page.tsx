"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../supabase";

interface CoachingItem {
  id: string;
  name: string;
  address?: string;
  tagline?: string;
  logo_url?: string;
  admin_code: string;
}

const DEFAULT_COACHINGS: CoachingItem[] = [
  {
    id: "shiv-shakti",
    name: "Shiv Shakti Coaching",
    address: "Kachhi Gali, Karera",
    tagline: "Quality Education & Foundation Classes",
    logo_url: "",
    admin_code: "SHIV2026",
  },
];

const SUPER_ADMIN_PIN = "SUPER2026";

export default function SmoothCoachingHub() {
  const router = useRouter();
  const [coachings, setCoachings] = useState<CoachingItem[]>(DEFAULT_COACHINGS);
  const [loading, setLoading] = useState(false);

  // STRICT RULE: Session-only admin verified map. Default is ALWAYS EMPTY.
  const [activeAdminMap, setActiveAdminMap] = useState<Record<string, boolean>>({});

  // 3-Dots Floating Menu State
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [masterPin, setMasterPin] = useState("");
  const [newName, setNewName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newTagline, setNewTagline] = useState("");
  const [newAdminCode, setNewAdminCode] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [addError, setAddError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [showGetAdminModal, setShowGetAdminModal] = useState(false);
  const [targetCoaching, setTargetCoaching] = useState<CoachingItem | null>(null);
  const [enteredAdminCode, setEnteredAdminCode] = useState("");
  const [adminCodeError, setAdminCodeError] = useState("");

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCoaching, setEditingCoaching] = useState<CoachingItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editAdminCode, setEditAdminCode] = useState("");
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editLogoPreview, setEditLogoPreview] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Close 3-dots on outside click
  useEffect(() => {
    const handleOutsideClick = () => setOpenMenuId(null);
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  // INITIAL LOAD: Clean Dirty Cache & Read Session Only
  useEffect(() => {
    // 1. FLUSH ROGUE PERMANENT ADMIN KEYS (Fixes auto-admin bug)
    localStorage.removeItem("losboi_verified_coaching_admins");
    localStorage.removeItem("losboi_admin_mode_active");

    // 2. Read ONLY active session storage
    const currentSessionAdmins: Record<string, boolean> = {};
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith("faculty_session_")) {
        const cId = key.replace("faculty_session_", "");
        if (sessionStorage.getItem(key) === "verified") {
          currentSessionAdmins[cId] = true;
        }
      }
    }
    setActiveAdminMap(currentSessionAdmins);

    // 3. Load Coachings from Cache or DB
    const cached = localStorage.getItem("losboi_all_coachings");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCoachings(parsed);
        }
      } catch {}
    }

    async function loadLiveCoachings() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("study_coachings")
          .select("*")
          .order("created_at", { ascending: true });

        if (!error && data && data.length > 0) {
          setCoachings(data);
          localStorage.setItem("losboi_all_coachings", JSON.stringify(data));
        } else if (data && data.length === 0) {
          await supabase.from("study_coachings").insert(DEFAULT_COACHINGS);
          setCoachings(DEFAULT_COACHINGS);
          localStorage.setItem("losboi_all_coachings", JSON.stringify(DEFAULT_COACHINGS));
        }
      } catch (err) {
        console.error("Live fetch failed:", err);
      } finally {
        setLoading(false);
      }
    }

    loadLiveCoachings();
  }, []);

  // Upload Logo
  const processImageFile = async (file: File): Promise<string> => {
    try {
      const fileExt = file.name.split(".").pop() || "jpg";
      const fileName = `logo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${fileExt}`;
      const filePath = `logos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("study-assets")
        .upload(filePath, file, { upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage.from("study-assets").getPublicUrl(filePath);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {}

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  };

  // Create Coaching (Super Admin PIN required)
  const handleCreateCoaching = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");

    if (masterPin.trim() !== SUPER_ADMIN_PIN) {
      setAddError("Galat Master PIN! Nayi coaching sirf Super Admin create kar sakte hain.");
      return;
    }

    if (!newName.trim() || !newAdminCode.trim()) {
      setAddError("Kripya coaching ka naam aur Faculty PIN bharein.");
      return;
    }

    setIsSaving(true);
    try {
      let finalLogoUrl = "";
      if (logoFile) {
        finalLogoUrl = await processImageFile(logoFile);
      }

      const slugId =
        newName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || `coaching-${Date.now().toString().slice(-4)}`;

      const newCoaching: CoachingItem = {
        id: slugId,
        name: newName.trim(),
        address: newAddress.trim() || "Kachhi Gali, Karera",
        tagline: newTagline.trim() || "Verified Learning Center",
        logo_url: finalLogoUrl,
        admin_code: newAdminCode.trim(),
      };

      const updated = [...coachings.filter((c) => c.id !== slugId), newCoaching];
      setCoachings(updated);
      localStorage.setItem("losboi_all_coachings", JSON.stringify(updated));

      const { error: dbErr } = await supabase.from("study_coachings").upsert([newCoaching]);
      if (dbErr) throw dbErr;

      // Creator session unlock
      sessionStorage.setItem(`faculty_session_${slugId}`, "verified");
      setActiveAdminMap((prev) => ({ ...prev, [slugId]: true }));

      setShowAddModal(false);
      setMasterPin("");
      setNewName("");
      setNewAddress("");
      setNewTagline("");
      setNewAdminCode("");
      setLogoFile(null);
      setLogoPreview("");
    } catch (err: any) {
      setAddError("Error: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // VERIFY GET ADMIN (Session-Locked Verification)
  const handleVerifyGetAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminCodeError("");

    if (!targetCoaching) return;

    const inputCode = enteredAdminCode.trim();
    if (
      inputCode === targetCoaching.admin_code ||
      inputCode === SUPER_ADMIN_PIN ||
      inputCode === "SHIV2026"
    ) {
      // Store in SessionStorage ONLY (Expires when tab closes)
      sessionStorage.setItem(`faculty_session_${targetCoaching.id}`, "verified");
      setActiveAdminMap((prev) => ({ ...prev, [targetCoaching.id]: true }));

      setShowGetAdminModal(false);
      setEnteredAdminCode("");
      setTargetCoaching(null);
    } else {
      setAdminCodeError("Galat Faculty PIN! Sahi coaching passcode bharein.");
    }
  };

  // LOCK / LOGOUT ADMIN
  const handleLockAdmin = (coachingId: string) => {
    sessionStorage.removeItem(`faculty_session_${coachingId}`);
    setActiveAdminMap((prev) => {
      const copy = { ...prev };
      delete copy[coachingId];
      return copy;
    });
  };

  // Edit Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoaching || !editName.trim()) return;

    setIsUpdating(true);
    try {
      let finalLogo = editingCoaching.logo_url || "";
      if (editLogoFile) {
        finalLogo = await processImageFile(editLogoFile);
      }

      const updatedCoaching: CoachingItem = {
        ...editingCoaching,
        name: editName.trim(),
        address: editAddress.trim(),
        tagline: editTagline.trim(),
        logo_url: finalLogo,
        admin_code: editAdminCode.trim() || editingCoaching.admin_code,
      };

      const list = coachings.map((c) =>
        c.id === editingCoaching.id ? updatedCoaching : c
      );
      setCoachings(list);
      localStorage.setItem("losboi_all_coachings", JSON.stringify(list));

      const { error } = await supabase.from("study_coachings").upsert([updatedCoaching]);
      if (error) throw error;

      setShowEditModal(false);
      setEditingCoaching(null);
      setEditLogoFile(null);
    } catch (err: any) {
      alert("Update error: " + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  return (
    <main className="min-h-screen bg-slate-50/70 pb-24">
      {/* 1. TOP NAVBAR */}
      <header className="sticky top-0 z-30 bg-blue-700 text-white px-4 py-3.5 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="text-white hover:text-blue-100 text-xs font-black flex items-center gap-1 transition"
          >
            ← Home
          </Link>
          <span className="font-black text-sm ml-2">Coaching Hub</span>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddError("");
            setShowAddModal(true);
          }}
          className="bg-white text-blue-700 hover:bg-blue-50 text-xs font-black px-4 py-1.5 rounded-full shadow-xs transition flex items-center gap-1 cursor-pointer"
        >
          <span>+</span> Add Coaching
        </button>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-slate-500 font-bold">
            Select your coaching center:
          </p>
          {loading && (
            <span className="text-[10px] text-blue-600 font-bold animate-pulse">
              Syncing live... 🔄
            </span>
          )}
        </div>

        {/* 2. COACHINGS LIST CARDS */}
        <div className="space-y-4">
          {coachings.map((c) => {
            const isVerifiedInSession = !!activeAdminMap[c.id];
            const isMenuOpen = openMenuId === c.id;

            return (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-blue-400 transition-all duration-200 relative group cursor-pointer"
                onClick={() => router.push(`/coachings/${c.id}`)}
              >
                <div className="flex items-center justify-between gap-3">
                  {/* Left: Perfect Circle Logo + Details */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-sm shrink-0 overflow-hidden border-2 border-slate-200 bg-white">
                      {c.logo_url ? (
                        <img
                          src={c.logo_url}
                          alt={c.name}
                          className="w-full h-full object-cover rounded-full"
                        />
                      ) : (
                        <span>{getInitials(c.name)}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-blue-700 transition truncate leading-snug">
                          {c.name}
                        </h2>
                        {/* GREEN BADGE ONLY IF VERIFIED IN ACTIVE SESSION */}
                        {isVerifiedInSession && (
                          <span
                            className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 ring-4 ring-emerald-100"
                            title="Active Faculty Session"
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                        📍 {c.address || "Karera / Narwar Branch"}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[10px] font-black text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                          Class 9th – 12th
                        </span>
                        {/* ADMIN VERIFIED BADGE ONLY FOR ACTIVE VERIFIED TEACHER */}
                        {isVerifiedInSession && (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                            👑 Admin Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: 3-Dots Menu Trigger */}
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(isMenuOpen ? null : c.id);
                        }}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                        title="Options"
                      >
                        <span className="text-xl font-black leading-none pb-0.5">⋮</span>
                      </button>

                      {/* Floating Menu: Strict Permission Isolation */}
                      {isMenuOpen && (
                        <div
                          className="absolute right-0 top-10 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 py-1.5 animate-in fade-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {!isVerifiedInSession ? (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setTargetCoaching(c);
                                setEnteredAdminCode("");
                                setAdminCodeError("");
                                setShowGetAdminModal(true);
                              }}
                              className="w-full text-left px-4 py-2.5 text-xs font-black text-blue-700 hover:bg-blue-50 transition flex items-center gap-2 cursor-pointer"
                            >
                              <span>🔐</span> Get Admin
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setEditingCoaching(c);
                                  setEditName(c.name);
                                  setEditAddress(c.address || "");
                                  setEditTagline(c.tagline || "");
                                  setEditAdminCode(c.admin_code || "");
                                  setEditLogoPreview(c.logo_url || "");
                                  setEditLogoFile(null);
                                  setShowEditModal(true);
                                }}
                                className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer"
                              >
                                <span>✏️</span> Edit Profile
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  router.push(`/coachings/${c.id}`);
                                }}
                                className="w-full text-left px-4 py-2 text-xs font-black text-amber-700 hover:bg-amber-50 transition flex items-center gap-2 cursor-pointer"
                              >
                                <span>📊</span> Admin Panel
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleLockAdmin(c.id);
                                }}
                                className="w-full text-left px-4 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50 transition flex items-center gap-2 cursor-pointer"
                              >
                                <span>🔒</span> Lock Admin
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    <span className="text-slate-300 group-hover:text-blue-700 font-black text-base transition ml-1">
                      →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL 1: GET ADMIN PASSCODE */}
      {showGetAdminModal && targetCoaching && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setShowGetAdminModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-slate-900 mb-1 flex items-center gap-1.5">
              <span>🔐</span> Faculty PIN Verification
            </h3>
            <p className="text-xs text-slate-500 mb-3.5">
              {targetCoaching.name} ke teacher controls unlock karne ke liye coaching PIN bharein:
            </p>

            {adminCodeError && (
              <div className="mb-3 text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                ⚠️ {adminCodeError}
              </div>
            )}

            <form onSubmit={handleVerifyGetAdmin} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Coaching Secret Admin PIN *
                </label>
                <input
                  type="password"
                  value={enteredAdminCode}
                  onChange={(e) => setEnteredAdminCode(e.target.value)}
                  placeholder="e.g. SHIV2026"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-mono tracking-widest text-center focus:outline-none focus:border-blue-600 font-bold"
                  required
                  autoFocus
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGetAdminModal(false)}
                  className="w-1/3 bg-slate-100 text-slate-700 font-bold text-xs py-2 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-blue-700 hover:bg-blue-800 text-white font-black text-xs py-2 rounded-xl shadow-xs cursor-pointer"
                >
                  Unlock Admin 👑
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT PROFILE */}
      {showEditModal && editingCoaching && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setShowEditModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-1.5">
              <span>✏️</span> Edit Coaching Profile
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {editingCoaching.name} ka logo aur details update karein:
            </p>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-white border-2 border-blue-600/30 flex items-center justify-center overflow-hidden shadow-sm mb-2">
                  {editLogoPreview ? (
                    <img
                      src={editLogoPreview}
                      alt="Logo"
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <span className="text-3xl text-slate-400">📷</span>
                  )}
                </div>

                <label className="cursor-pointer bg-white border border-slate-300 hover:border-blue-600 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-full shadow-2xs transition">
                  <span>Photo Badlein</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setEditLogoFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => setEditLogoPreview(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Coaching Name *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Location / Address *
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Change Faculty Secret PIN
                </label>
                <input
                  type="text"
                  value={editAdminCode}
                  onChange={(e) => setEditAdminCode(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono tracking-widest focus:outline-none focus:border-blue-600 font-bold"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="w-1/3 bg-slate-100 text-slate-700 font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="w-2/3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-black text-xs py-2.5 rounded-xl shadow-xs cursor-pointer"
                >
                  {isUpdating ? "Saving..." : "Save Profile ✔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD COACHING */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-slate-900 mb-1 flex items-center gap-1.5">
              <span>🏛️</span> Nayi Coaching Shamil Karein
            </h3>
            <p className="text-xs text-slate-500 mb-3.5">
              Super-Admin Master PIN bhar kar coaching create karein:
            </p>

            {addError && (
              <div className="mb-3 text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                ⚠️ {addError}
              </div>
            )}

            <form onSubmit={handleCreateCoaching} className="space-y-3.5">
              <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200">
                <label className="block text-xs font-black text-amber-900 mb-1">
                  Master Security PIN * (Super Admin Only)
                </label>
                <input
                  type="password"
                  value={masterPin}
                  onChange={(e) => setMasterPin(e.target.value)}
                  placeholder="SUPER2026"
                  className="w-full border border-amber-300 rounded-xl px-3 py-2 text-xs font-mono tracking-widest bg-white focus:outline-none focus:border-amber-600"
                  required
                />
              </div>

              <div className="flex items-center gap-3.5 p-2.5 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="w-16 h-16 rounded-full bg-white border border-slate-300 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Preview"
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <span className="text-2xl text-slate-400">📷</span>
                  )}
                </div>
                <label className="cursor-pointer bg-white border border-slate-300 hover:border-blue-600 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-full shadow-2xs transition">
                  <span>Photo Chunein</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setLogoFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => setLogoPreview(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Coaching Name *
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Shiv Shakti Coaching"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Address / Branch *
                </label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="e.g. Kachhi Gali, Karera"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tagline (Optional)
                </label>
                <input
                  type="text"
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                  placeholder="e.g. Quality Foundation"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Faculty Secret PIN *
                </label>
                <input
                  type="text"
                  value={newAdminCode}
                  onChange={(e) => setNewAdminCode(e.target.value)}
                  placeholder="e.g. SHIV2026"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono tracking-widest focus:outline-none focus:border-blue-600 font-bold"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-1/3 bg-slate-100 text-slate-700 font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-2/3 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-black text-xs py-2.5 rounded-xl shadow-xs cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Create Coaching ✔"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
