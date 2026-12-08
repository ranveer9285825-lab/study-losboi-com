"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "../supabase";

function makeTableHtml(headers: string[], rows: string[][]) {
  const ths = headers.map((h) => `<th contenteditable="false">${h}</th>`).join("");
  const trs = rows
    .map(
      (r) =>
        `<tr>` +
        r.map((c) => `<td contenteditable="false">${c}</td>`).join("") +
        `</tr>`
    )
    .join("");

  return `
  <div class="diff-table-wrap" contenteditable="false">
    <div class="diff-table-scroll">
      <table class="diff-table">
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>
    <div class="diff-controls">
      <button type="button" class="dc-btn" data-act="add-col">+ Column</button>
      <button type="button" class="dc-btn" data-act="add-row">+ Row</button>
      <button type="button" class="dc-btn del" data-act="del-table">🗑️ Remove Table</button>
    </div>
  </div>`;
}

function ChapterDynamicEngine() {
  const searchParams = useSearchParams();
  const chapterId = searchParams?.get("id") || "";
  const coachingId = searchParams?.get("coaching") || "shiv-shakti";
  const subjectId = searchParams?.get("subject") || "";
  const className = searchParams?.get("class") || "Class 9th";

  // Dynamic Content States
  const [authorName, setAuthorName] = useState("");
  const [chapterTitle, setChapterTitle] = useState("");
  const [description, setDescription] = useState("");
  const [summary, setSummary] = useState("");
  const [htmlContent, setHtmlContent] = useState("");

  const [loading, setLoading] = useState(true);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const fileImgRef = useRef<HTMLInputElement>(null);

  // Floating Toolbar
  const [sliderPos, setSliderPos] = useState<{ top: number; left: number } | null>(null);
  const [savedRange, setSavedRange] = useState<Range | null>(null);
  const [showTableModal, setShowTableModal] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2600);
  };

  useEffect(() => {
    async function loadSpecificChapter() {
      setLoading(true);
      try {
        // 1. Check User & Admin Permissions
        const savedAuth = localStorage.getItem("losboi_auth_session");
        let activeAdmin = false;
        if (savedAuth) {
          const parsed = JSON.parse(savedAuth);
          setCurrentUser(parsed);
          if (parsed.role === "admin" && (parsed.coachingId === coachingId || !parsed.coachingId)) {
            activeAdmin = true;
            setIsAdminUser(true);
          }
        }

        const savedAdmin = localStorage.getItem("losboi_admin_coaching");
        if (savedAdmin) {
          const parsedAdmin = JSON.parse(savedAdmin);
          if (parsedAdmin.coachingId === coachingId && parsedAdmin.isAdmin) {
            activeAdmin = true;
            setIsAdminUser(true);
          }
        }

        // 2. Fetch specific chapter from Supabase study_chapters
        const { data: dbChapter, error: dbErr } = await supabase
          .from("study_chapters")
          .select("*")
          .eq("id", chapterId)
          .eq("coaching_id", coachingId)
          .maybeSingle();

        if (dbChapter && !dbErr) {
          setAuthorName(dbChapter.author || "Faculty");
          setChapterTitle(dbChapter.title || "Chapter Notes");
          setDescription(dbChapter.description || "");
          setSummary(dbChapter.summary || "");
          setHtmlContent(dbChapter.html_content || "");
        } else {
          // Check local device backup for this specific chapter
          const localKey = `losboi_ch_data_${coachingId}_${chapterId}`;
          const localSaved = localStorage.getItem(localKey);

          if (localSaved) {
            const parsed = JSON.parse(localSaved);
            setAuthorName(parsed.author || "Faculty");
            setChapterTitle(parsed.title || "Chapter Notes");
            setDescription(parsed.description || "");
            setSummary(parsed.summary || "");
            setHtmlContent(parsed.html || "");
          } else {
            // New / Unwritten Chapter structure
            setAuthorName("Subject Faculty");
            setChapterTitle(`Chapter Notes (${chapterId})`);
            setDescription("Is chapter ka introduction aur overview yahan likhein...");
            setSummary("Chapter complete hone ke baad mukhya binding points yahan aayenge.");
            setHtmlContent(
              activeAdmin
                ? `<p>Yahan apne chapter ke theory notes, questions aur headings likhna shuru karein. Upar <b>"✏️ Edit Notes"</b> dabayein aur text ke beech tap karke photo ya comparison table jodein.</p>`
                : ""
            );
          }
        }
      } catch (e) {
        console.error("Load chapter error:", e);
      } finally {
        setLoading(false);
      }
    }

    if (chapterId) {
      loadSpecificChapter();
    }
  }, [chapterId, coachingId]);

  // Persist edits specifically for this chapter ID
  const persistData = async (newHtml?: string) => {
    const finalHtml = newHtml !== undefined ? newHtml : editorRef.current?.innerHTML || htmlContent;

    const dataObj = {
      author: authorName,
      title: chapterTitle,
      description,
      summary,
      html: finalHtml,
    };

    localStorage.setItem(`losboi_ch_data_${coachingId}_${chapterId}`, JSON.stringify(dataObj));

    try {
      await supabase.from("study_chapters").upsert([
        {
          id: chapterId,
          coaching_id: coachingId,
          subject_id: subjectId || null,
          author: authorName,
          title: chapterTitle,
          description,
          summary,
          html_content: finalHtml,
        },
      ]);
    } catch {
      // offline fallback
    }
  };

  const toggleEdit = () => {
    if (!isAdminUser) return;
    const next = !isEditMode;
    setIsEditMode(next);
    setSliderPos(null);

    if (!next && editorRef.current) {
      persistData(editorRef.current.innerHTML);
      showToast("Notes saved successfully!");
    } else {
      showToast("Edit mode active. Click any line to add photos or tables!");
    }
  };

  const handleEditorSelection = () => {
    if (!isEditMode) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);

    if (!editorRef.current || !editorRef.current.contains(range.startContainer)) return;

    const element =
      range.startContainer.nodeType === 1
        ? (range.startContainer as HTMLElement)
        : range.startContainer.parentElement;

    if (element?.closest(".diff-table-wrap")) {
      setSliderPos(null);
      return;
    }

    setSavedRange(range.cloneRange());
    const rect = range.getBoundingClientRect();
    const vw = window.innerWidth;
    const top = Math.max(80, rect.bottom + window.scrollY + 8);
    const left = Math.max(12, Math.min(rect.left - 40, vw - 290));

    setSliderPos({ top, left });
  };

  // Clean text paste (No chunky forced bold)
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (!isEditMode) return;
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;

    const range = sel.getRangeAt(0);
    range.deleteContents();

    const lines = text.split(/\r?\n/);
    const frag = document.createDocumentFragment();
    lines.forEach((line, idx) => {
      const span = document.createElement("span");
      span.style.fontWeight = "400";
      span.textContent = line;
      frag.appendChild(span);
      if (idx < lines.length - 1) frag.appendChild(document.createElement("br"));
    });

    range.insertNode(frag);
    range.collapse(false);
    if (editorRef.current) persistData(editorRef.current.innerHTML);
  };

  const insertNodeAtCursor = (node: HTMLElement) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    const sel = window.getSelection();
    if (savedRange && editorRef.current.contains(savedRange.startContainer)) {
      savedRange.collapse(false);
      savedRange.insertNode(node);

      const br = document.createElement("div");
      br.style.fontWeight = "400";
      br.innerHTML = "<br>";
      node.parentNode?.insertBefore(br, node.nextSibling);

      const newRange = document.createRange();
      newRange.setStart(br, 0);
      newRange.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(newRange);
      setSavedRange(newRange.cloneRange());
    } else {
      editorRef.current.appendChild(node);
    }

    persistData(editorRef.current.innerHTML);
    setSliderPos(null);
  };

  const insertComparisonTable = (cols: number) => {
    setShowTableModal(false);
    const headers: string[] = [];
    const r1: string[] = [];
    const r2: string[] = [];

    for (let i = 1; i <= cols; i++) {
      headers.push(`Column ${i}`);
      r1.push(`Point 1 detail...`);
      r2.push(`Point 2 detail...`);
    }

    const temp = document.createElement("div");
    temp.innerHTML = makeTableHtml(headers, [r1, r2]).trim();
    const wrap = temp.firstElementChild as HTMLElement;
    wrap.querySelectorAll("th, td").forEach((cell) => {
      (cell as HTMLElement).contentEditable = "true";
    });

    insertNodeAtCursor(wrap);
    showToast(`${cols}-Column comparison table inserted!`);
  };

  const toggleBold = () => {
    document.execCommand("bold", false);
    if (editorRef.current) persistData(editorRef.current.innerHTML);
  };

  // Upload Photo to Supabase 'study-assets'
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImg(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const filePath = `chapter-diagrams/${chapterId}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("study-assets")
        .upload(filePath, file, { upsert: true });

      let imgUrl = "";

      if (!uploadError) {
        const { data } = supabase.storage.from("study-assets").getPublicUrl(filePath);
        imgUrl = data.publicUrl;
      } else {
        const reader = new FileReader();
        await new Promise<void>((resolve) => {
          reader.onload = (ev) => {
            imgUrl = ev.target?.result as string;
            resolve();
          };
          reader.readAsDataURL(file);
        });
      }

      const card = document.createElement("div");
      card.className = "inline-media";
      card.contentEditable = "false";
      card.innerHTML = `<button class="media-del-btn" type="button">🗑️ Remove</button><img src="${imgUrl}" alt="Chapter Diagram" style="width:100%;border-radius:12px;display:block;" />`;

      insertNodeAtCursor(card);
      showToast("Photo added at your cursor!");
    } catch {
      showToast("Upload failed, please retry.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;

    if (target.classList.contains("media-del-btn")) {
      e.preventDefault();
      target.closest(".inline-media")?.remove();
      if (editorRef.current) persistData(editorRef.current.innerHTML);
      showToast("Media removed.");
      return;
    }

    const act = target.getAttribute("data-act");
    if (!act) return;

    const tWrap = target.closest(".diff-table-wrap");
    const table = tWrap?.querySelector("table");
    if (!tWrap || !table) return;

    if (act === "del-table") {
      tWrap.remove();
      showToast("Table removed.");
    } else if (act === "add-row") {
      const cols = table.querySelector("thead tr")?.children.length || 2;
      const tr = document.createElement("tr");
      for (let i = 0; i < cols; i++) {
        const td = document.createElement("td");
        td.contentEditable = isEditMode ? "true" : "false";
        td.textContent = "New point...";
        tr.appendChild(td);
      }
      table.querySelector("tbody")?.appendChild(tr);
      showToast("Row added!");
    } else if (act === "add-col") {
      const headTr = table.querySelector("thead tr");
      if (headTr) {
        const th = document.createElement("th");
        th.contentEditable = isEditMode ? "true" : "false";
        th.textContent = `Column ${headTr.children.length + 1}`;
        headTr.appendChild(th);
      }
      table.querySelectorAll("tbody tr").forEach((tr) => {
        const td = document.createElement("td");
        td.contentEditable = isEditMode ? "true" : "false";
        td.textContent = "Point detail...";
        tr.appendChild(td);
      });
      showToast("Column added!");
    }

    if (editorRef.current) persistData(editorRef.current.innerHTML);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p className="text-xs font-bold text-slate-500">Loading chapter notes...</p>
      </div>
    );
  }

  return (
    <main
      className={`min-h-screen bg-slate-100 pb-20 ${!isEditMode ? "select-none" : ""}`}
      onContextMenu={(e) => {
        if (!isEditMode) e.preventDefault();
      }}
    >
      <input
        type="file"
        ref={fileImgRef}
        accept="image/*"
        className="hidden"
        onChange={handleImageFileChange}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-blue-700 text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={`/coachings/${coachingId}`}
            className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg transition shrink-0"
          >
            ← Back
          </Link>
          <span className="font-extrabold text-sm truncate max-w-[200px]">
            {chapterTitle}
          </span>
        </div>

        {isAdminUser && (
          <button
            type="button"
            onClick={toggleEdit}
            className={`text-xs font-extrabold px-3.5 py-1.5 rounded-full transition shadow-sm ${
              isEditMode
                ? "bg-amber-400 text-slate-900"
                : "bg-white text-blue-800 hover:bg-blue-50"
            }`}
          >
            {isEditMode ? "💾 Save Changes" : "✏️ Edit Notes"}
          </button>
        )}
      </header>

      {isEditMode && (
        <div className="bg-amber-100 text-amber-900 px-4 py-2 text-center text-xs font-bold border-b border-amber-200">
          ✏️ Edit Mode Active — Click any text to add Photos, Comparison Tables or Bold text!
        </div>
      )}

      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="relative bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
          
          {/* Dynamic Watermark for Authenticated Student */}
          {!isEditMode && (
            <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-around items-center opacity-[0.04] rotate-[-22deg] font-extrabold text-xs sm:text-sm text-slate-900 select-none">
              <div>STUDY.LOSBOI.COM • VERIFIED LEARNING PORTAL</div>
              <div>
                {currentUser?.name || "STUDENT"}{" "}
                {currentUser?.phone ? `• ${currentUser.phone}` : "• ID: STU-OFFICIAL"}
              </div>
              <div>COPYING OR LEAKING STRICTLY FORBIDDEN</div>
            </div>
          )}

          {/* Chapter Top Header */}
          <div className="relative z-20 bg-gradient-to-b from-blue-50/80 to-white px-5 pt-7 pb-5 text-center border-b border-slate-100">
            {isEditMode ? (
              <div className="space-y-2 max-w-md mx-auto">
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Author / Faculty Name"
                  className="w-full text-center text-xs font-bold text-blue-700 bg-white border border-blue-300 rounded-lg px-3 py-1.5 focus:outline-none"
                />
                <input
                  type="text"
                  value={chapterTitle}
                  onChange={(e) => setChapterTitle(e.target.value)}
                  placeholder="Chapter Title (Hindi / English)"
                  className="w-full text-center text-lg font-extrabold text-slate-900 bg-white border border-blue-300 rounded-lg px-3 py-1.5 focus:outline-none"
                />
              </div>
            ) : (
              <>
                <span className="inline-block bg-blue-100 text-blue-800 text-xs font-extrabold px-3 py-1 rounded-full mb-2">
                  ✍️ {authorName}
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                  {chapterTitle}
                </h1>
              </>
            )}

            <div className="mt-3 max-w-xl mx-auto">
              {isEditMode ? (
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Chapter introduction overview..."
                  className="w-full text-xs text-slate-700 bg-white border border-blue-300 rounded-xl p-2.5 focus:outline-none"
                />
              ) : (
                <>
                  <p
                    className={`text-xs sm:text-sm text-slate-600 leading-relaxed ${
                      !showFullDesc ? "line-clamp-2" : ""
                    }`}
                  >
                    {description}
                  </p>
                  {description.length > 95 && (
                    <button
                      type="button"
                      onClick={() => setShowFullDesc(!showFullDesc)}
                      className="mt-1 text-xs font-extrabold text-blue-700 hover:text-blue-900"
                    >
                      {showFullDesc ? "Show Less ▲" : "Show More (और पढ़ें) ▼"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Notes Content Body */}
          <div className="relative z-20 p-5 sm:p-6 text-slate-800">
            {htmlContent || isEditMode ? (
              <div
                ref={editorRef}
                contentEditable={isEditMode}
                onPaste={handlePaste}
                onClick={handleEditorClick}
                onKeyUp={handleEditorSelection}
                onMouseUp={handleEditorSelection}
                onTouchEnd={handleEditorSelection}
                className={`rich-editor outline-none leading-relaxed text-[14.5px] ${
                  isEditMode
                    ? "border-2 border-blue-400 p-3 rounded-2xl bg-white shadow-inner"
                    : ""
                }`}
                dangerouslySetInnerHTML={{ __html: htmlContent }}
              />
            ) : (
              <div className="text-center py-12 text-slate-400">
                <p className="text-base font-bold text-slate-600">No notes published yet for this chapter.</p>
                <p className="text-xs mt-1">Teacher will upload verified notes and diagrams soon.</p>
              </div>
            )}
          </div>

          {/* End Chapter Summary Card */}
          {(summary || isEditMode) && (
            <div className="relative z-20 mx-5 sm:mx-6 mb-6 p-4 sm:p-5 bg-amber-50 border-l-4 border-amber-500 rounded-r-2xl">
              <h3 className="text-sm font-extrabold text-amber-900 mb-1.5">
                📌 पाठ का सारांश (Chapter Summary)
              </h3>
              {isEditMode ? (
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Key summary points..."
                  className="w-full text-xs text-amber-950 bg-white border border-amber-300 rounded-xl p-2.5 focus:outline-none"
                />
              ) : (
                <p className="text-xs sm:text-sm text-amber-950 leading-relaxed font-medium">
                  {summary}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Toolbar for Teacher Editing */}
      {isEditMode && sliderPos && (
        <div
          style={{ top: `${sliderPos.top}px`, left: `${sliderPos.left}px` }}
          className="fixed z-50 bg-slate-900 text-white px-2.5 py-1.5 rounded-full shadow-2xl flex items-center gap-1.5 border border-white/20 animate-fade-in"
          onMouseDown={(e) => e.preventDefault()}
        >
          <button
            type="button"
            onClick={() => fileImgRef.current?.click()}
            className="text-xs font-bold px-2.5 py-1 bg-white/10 hover:bg-blue-600 rounded-full transition flex items-center gap-1"
          >
            {uploadingImg ? "Uploading..." : "🖼️ Photo"}
          </button>
          <button
            type="button"
            onClick={() => setShowTableModal(true)}
            className="text-xs font-bold px-2.5 py-1 bg-white/10 hover:bg-blue-600 rounded-full transition flex items-center gap-1"
          >
            📊 Table
          </button>
          <button
            type="button"
            onClick={toggleBold}
            className="text-xs font-extrabold px-2.5 py-1 bg-white/10 hover:bg-blue-600 rounded-full transition"
          >
            𝐁 Bold
          </button>
          <button
            type="button"
            onClick={() => setSliderPos(null)}
            className="text-slate-400 hover:text-white px-1.5 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Table Columns Selection Modal */}
      {showTableModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setShowTableModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              📊 Insert Comparison Table
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Select columns count:
            </p>

            <div className="grid grid-cols-3 gap-2 mb-4">
              <button
                type="button"
                onClick={() => insertComparisonTable(2)}
                className="py-3 px-2 bg-blue-50 border border-blue-200 text-blue-900 font-extrabold text-xs rounded-xl hover:bg-blue-600 hover:text-white transition text-center"
              >
                2 Columns<br />
                <span className="font-normal text-[10px] opacity-80">(Difference A / B)</span>
              </button>
              <button
                type="button"
                onClick={() => insertComparisonTable(3)}
                className="py-3 px-2 bg-blue-50 border border-blue-200 text-blue-900 font-extrabold text-xs rounded-xl hover:bg-blue-600 hover:text-white transition text-center"
              >
                3 Columns<br />
                <span className="font-normal text-[10px] opacity-80">(Solid / Liquid / Gas)</span>
              </button>
              <button
                type="button"
                onClick={() => insertComparisonTable(4)}
                className="py-3 px-2 bg-blue-50 border border-blue-200 text-blue-900 font-extrabold text-xs rounded-xl hover:bg-blue-600 hover:text-white transition text-center"
              >
                4 Columns<br />
                <span className="font-normal text-[10px] opacity-80">(Detailed Matrix)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTableModal(false)}
              className="w-full bg-slate-100 text-slate-700 font-bold text-xs py-2 rounded-xl"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-2xl z-50">
          {toastMsg}
        </div>
      )}

      <style jsx global>{`
        .section-heading {
          font-size: 15px;
          font-weight: 800;
          color: #1e3a8a;
          margin: 18px 0 8px;
          padding-bottom: 4px;
          border-bottom: 2px solid #dbeafe;
        }
        .one-liner-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 12px;
          margin: 10px 0 16px;
          font-size: 13.5px;
          line-height: 1.7;
        }
        .qa-q {
          font-weight: 700;
          color: #0f172a;
          margin-top: 14px;
          background: #f1f5f9;
          padding: 8px 10px;
          border-left: 3.5px solid #1d4ed8;
          border-radius: 0 8px 8px 0;
        }
        .qa-a {
          font-weight: 400;
          color: #334155;
          margin-top: 6px;
          margin-bottom: 12px;
          padding-left: 6px;
          line-height: 1.65;
        }
        .diff-table-wrap {
          margin: 14px 0;
          border-radius: 14px;
          border: 1.5px solid #93c5fd;
          background: #ffffff;
          overflow: hidden;
        }
        .diff-table-scroll {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }
        .diff-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 290px;
          font-size: 13px;
        }
        .diff-table th {
          background: #1d4ed8;
          color: #ffffff;
          font-weight: 700;
          padding: 8px 10px;
          text-align: left;
          border-right: 1px solid rgba(255, 255, 255, 0.25);
        }
        .diff-table td {
          padding: 8px 10px;
          border-top: 1px solid #e2e8f0;
          border-right: 1px solid #e2e8f0;
          vertical-align: top;
          color: #1e293b;
          line-height: 1.5;
        }
        .diff-table tr:nth-child(even) td {
          background: #f8fafc;
        }
        .diff-controls {
          background: #eff6ff;
          padding: 6px 10px;
          border-top: 1px solid #bfdbfe;
          display: flex;
          gap: 6px;
          justify-content: flex-end;
        }
        .dc-btn {
          background: #ffffff;
          border: 1px solid #93c5fd;
          color: #1e3a8a;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 6px;
          cursor: pointer;
        }
        .dc-btn.del {
          color: #dc2626;
          border-color: #fecaca;
        }
        .inline-media {
          display: block;
          margin: 14px 0;
          position: relative;
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid #bfdbfe;
          background: #f8fafc;
        }
        .diagram-cap {
          background: #eff6ff;
          color: #1e3a8a;
          font-size: 11.5px;
          font-weight: 700;
          text-align: center;
          padding: 6px 8px;
          border-top: 1px solid #dbeafe;
        }
        .media-del-btn {
          position: absolute;
          top: 6px;
          right: 6px;
          background: rgba(220, 38, 38, 0.9);
          color: #ffffff;
          border: none;
          border-radius: 12px;
          padding: 2px 7px;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
          z-index: 10;
        }
      `}</style>
    </main>
  );
}

export default function ChapterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center">
          <p className="text-xs font-bold text-slate-500">Loading Chapter Notes...</p>
        </div>
      }
    >
      <ChapterDynamicEngine />
    </Suspense>
  );
}
