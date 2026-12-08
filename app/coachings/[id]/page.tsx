"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../supabase";

interface SubjectItem {
  id: string;
  name: string;
  icon: string;
  class_name: string;
  stream?: string;
  is_custom?: boolean;
}

interface ChapterItem {
  id: string;
  coaching_id: string;
  class_name: string;
  stream?: string;
  subject_id: string;
  chapter_no: number;
  title: string;
  author: string;
  tags: string;
  is_free: boolean;
  engine_type?: string;
}

interface BookPart {
  id?: string;
  part_label: string;
  title: string;
  subtitle: string;
  download_url: string;
}

// Master Recognized Curriculums
const MASTER_CURRICULUM: SubjectItem[] = [
  // Class 9th
  { id: "c9-sci", name: "Science (विज्ञान)", icon: "🔬", class_name: "Class 9th" },
  { id: "c9-math", name: "Maths (गणित - Ganita Manjari)", icon: "📐", class_name: "Class 9th" },
  { id: "c9-soc", name: "Social Science (समाज का अध्ययन)", icon: "🌍", class_name: "Class 9th" },
  { id: "c9-hin", name: "Hindi (गंगा)", icon: "📖", class_name: "Class 9th" },
  { id: "c9-eng", name: "English (Kaveri)", icon: "🔤", class_name: "Class 9th" },
  { id: "c9-sans", name: "Sanskrit (शारदा)", icon: "📜", class_name: "Class 9th" },

  // Class 10th
  { id: "c10-sci", name: "Science (विज्ञान)", icon: "🔬", class_name: "Class 10th" },
  { id: "c10-math", name: "Maths (गणित)", icon: "📐", class_name: "Class 10th" },
  { id: "c10-soc", name: "Social Science (सामाजिक विज्ञान)", icon: "🌍", class_name: "Class 10th" },
  { id: "c10-hin", name: "Hindi (हिंदी)", icon: "📖", class_name: "Class 10th" },
  { id: "c10-eng", name: "English (अंग्रेज़ी)", icon: "🔤", class_name: "Class 10th" },
  { id: "c10-sans", name: "Sanskrit (शेमुषी II)", icon: "📜", class_name: "Class 10th" },

  // Class 11th - Arts
  { id: "c11-ar-hist", name: "History (विश्व इतिहास)", icon: "🏛️", class_name: "Class 11th", stream: "Arts" },
  { id: "c11-ar-pol", name: "Political Science (राजनीति विज्ञान)", icon: "⚖️", class_name: "Class 11th", stream: "Arts" },
  { id: "c11-ar-geo", name: "Geography (भूगोल)", icon: "🗺️", class_name: "Class 11th", stream: "Arts" },
  { id: "c11-ar-eco", name: "Economics (अर्थशास्त्र)", icon: "📈", class_name: "Class 11th", stream: "Arts" },
  { id: "c11-ar-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 11th", stream: "Arts" },
  { id: "c11-ar-eng", name: "English (Hornbill / Snapshots)", icon: "🔤", class_name: "Class 11th", stream: "Arts" },
  { id: "c11-ar-sans", name: "Sanskrit (शाश्वती)", icon: "📜", class_name: "Class 11th", stream: "Arts" },

  // Class 11th - Maths
  { id: "c11-m-phy", name: "Physics (भौतिक विज्ञान)", icon: "⚡", class_name: "Class 11th", stream: "Maths" },
  { id: "c11-m-chem", name: "Chemistry (रसायन विज्ञान)", icon: "🧪", class_name: "Class 11th", stream: "Maths" },
  { id: "c11-m-math", name: "Mathematics (गणित)", icon: "📐", class_name: "Class 11th", stream: "Maths" },
  { id: "c11-m-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 11th", stream: "Maths" },
  { id: "c11-m-eng", name: "English (Hornbill / Snapshots)", icon: "🔤", class_name: "Class 11th", stream: "Maths" },

  // Class 11th - Biology
  { id: "c11-b-bio", name: "Biology (जीव विज्ञान)", icon: "🧬", class_name: "Class 11th", stream: "Biology" },
  { id: "c11-b-phy", name: "Physics (भौतिक विज्ञान)", icon: "⚡", class_name: "Class 11th", stream: "Biology" },
  { id: "c11-b-chem", name: "Chemistry (रसायन विज्ञान)", icon: "🧪", class_name: "Class 11th", stream: "Biology" },
  { id: "c11-b-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 11th", stream: "Biology" },
  { id: "c11-b-eng", name: "English (Hornbill / Snapshots)", icon: "🔤", class_name: "Class 11th", stream: "Biology" },

  // Class 11th - Commerce
  { id: "c11-c-acc", name: "Accountancy (लेखाशास्त्र)", icon: "📊", class_name: "Class 11th", stream: "Commerce" },
  { id: "c11-c-bst", name: "Business Studies (व्यवसाय अध्ययन)", icon: "💼", class_name: "Class 11th", stream: "Commerce" },
  { id: "c11-c-eco", name: "Economics (अर्थशास्त्र)", icon: "📈", class_name: "Class 11th", stream: "Commerce" },
  { id: "c11-c-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 11th", stream: "Commerce" },
  { id: "c11-c-eng", name: "English (Hornbill / Snapshots)", icon: "🔤", class_name: "Class 11th", stream: "Commerce" },

  // Class 11th - Agriculture
  { id: "c11-a-sci", name: "कृषि विज्ञान एवं गणित के मूल तत्व", icon: "🌾", class_name: "Class 11th", stream: "Agriculture" },
  { id: "c11-a-crp", name: "फसल उत्पादन एवं उद्यान शास्त्र", icon: "🌱", class_name: "Class 11th", stream: "Agriculture" },
  { id: "c11-a-ani", name: "पशुपालन, दुग्ध व्यवसाय एवं मत्स्य", icon: "🐄", class_name: "Class 11th", stream: "Agriculture" },
  { id: "c11-a-hin", name: "Hindi (हिंदी)", icon: "📖", class_name: "Class 11th", stream: "Agriculture" },
  { id: "c11-a-eng", name: "English (अंग्रेज़ी)", icon: "🔤", class_name: "Class 11th", stream: "Agriculture" },

  // Class 12th - Arts
  { id: "c12-ar-hist", name: "History (भारतीय इतिहास के विषय)", icon: "🏛️", class_name: "Class 12th", stream: "Arts" },
  { id: "c12-ar-pol", name: "Political Science (राजनीति विज्ञान)", icon: "⚖️", class_name: "Class 12th", stream: "Arts" },
  { id: "c12-ar-geo", name: "Geography (भूगोल)", icon: "🗺️", class_name: "Class 12th", stream: "Arts" },
  { id: "c12-ar-eco", name: "Economics (अर्थशास्त्र)", icon: "📈", class_name: "Class 12th", stream: "Arts" },
  { id: "c12-ar-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 12th", stream: "Arts" },
  { id: "c12-ar-eng", name: "English (Flamingo / Vistas)", icon: "🔤", class_name: "Class 12th", stream: "Arts" },
  { id: "c12-ar-sans", name: "Sanskrit (शाश्वती II)", icon: "📜", class_name: "Class 12th", stream: "Arts" },

  // Class 12th - Maths
  { id: "c12-m-phy", name: "Physics (भौतिक विज्ञान)", icon: "⚡", class_name: "Class 12th", stream: "Maths" },
  { id: "c12-m-chem", name: "Chemistry (रसायन विज्ञान)", icon: "🧪", class_name: "Class 12th", stream: "Maths" },
  { id: "c12-m-math", name: "Mathematics (गणित)", icon: "📐", class_name: "Class 12th", stream: "Maths" },
  { id: "c12-m-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 12th", stream: "Maths" },
  { id: "c12-m-eng", name: "English (Flamingo / Vistas)", icon: "🔤", class_name: "Class 12th", stream: "Maths" },

  // Class 12th - Biology
  { id: "c12-b-bio", name: "Biology (जीव विज्ञान)", icon: "🧬", class_name: "Class 12th", stream: "Biology" },
  { id: "c12-b-phy", name: "Physics (भौतिक विज्ञान)", icon: "⚡", class_name: "Class 12th", stream: "Biology" },
  { id: "c12-b-chem", name: "Chemistry (रसायन विज्ञान)", icon: "🧪", class_name: "Class 12th", stream: "Biology" },
  { id: "c12-b-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 12th", stream: "Biology" },
  { id: "c12-b-eng", name: "English (Flamingo / Vistas)", icon: "🔤", class_name: "Class 12th", stream: "Biology" },

  // Class 12th - Commerce
  { id: "c12-c-acc", name: "Accountancy (लेखाशास्त्र)", icon: "📊", class_name: "Class 12th", stream: "Commerce" },
  { id: "c12-c-bst", name: "Business Studies (व्यवसाय अध्ययन)", icon: "💼", class_name: "Class 12th", stream: "Commerce" },
  { id: "c12-c-eco", name: "Economics (अर्थशास्त्र)", icon: "📈", class_name: "Class 12th", stream: "Commerce" },
  { id: "c12-c-hin", name: "Hindi (आरोह / वितान)", icon: "📖", class_name: "Class 12th", stream: "Commerce" },
  { id: "c12-c-eng", name: "English (Flamingo / Vistas)", icon: "🔤", class_name: "Class 12th", stream: "Commerce" },

  // Class 12th - Agriculture
  { id: "c12-a-sci", name: "कृषि विज्ञान एवं गणित के मूल तत्व", icon: "🌾", class_name: "Class 12th", stream: "Agriculture" },
  { id: "c12-a-crp", name: "फसल उत्पादन एवं उद्यान शास्त्र", icon: "🌱", class_name: "Class 12th", stream: "Agriculture" },
  { id: "c12-a-ani", name: "पशुपालन, दुग्ध व्यवसाय एवं मत्स्य", icon: "🐄", class_name: "Class 12th", stream: "Agriculture" },
  { id: "c12-a-hin", name: "Hindi (हिंदी)", icon: "📖", class_name: "Class 12th", stream: "Agriculture" },
  { id: "c12-a-eng", name: "English (अंग्रेज़ी)", icon: "🔤", class_name: "Class 12th", stream: "Agriculture" },
];

const STREAM_OPTIONAL_SUBJECTS: Record<string, { name: string; icon: string }[]> = {
  Arts: [
    { name: "समाजशास्त्र (Sociology)", icon: "👥" },
    { name: "मनोविज्ञान (Psychology)", icon: "🧠" },
    { name: "गृह विज्ञान (Home Science)", icon: "🏠" },
    { name: "हिंदी ऐच्छिक (अंतरा / अंतराल)", icon: "📖" },
    { name: "उर्दू (Urdu Core)", icon: "📜" },
  ],
  Maths: [
    { name: "कंप्यूटर साइंस (Computer Science)", icon: "💻" },
    { name: "इन्फॉर्मेटिक्स प्रैक्टिसेज (IP)", icon: "🖥️" },
    { name: "शारीरिक शिक्षा (Physical Education)", icon: "🏃" },
  ],
  Biology: [
    { name: "बायोटेक्नोलॉजी (Biotechnology)", icon: "🔬" },
    { name: "शारीरिक शिक्षा (Physical Education)", icon: "🏃" },
    { name: "मनोविज्ञान (Psychology)", icon: "🧠" },
  ],
  Commerce: [
    { name: "इन्फॉर्मेटिक्स प्रैक्टिसेज (IP)", icon: "🖥️" },
    { name: "अनुप्रयुक्त गणित (Applied Maths)", icon: "📐" },
    { name: "कंप्यूटर एप्लीकेशन (Computer App)", icon: "💻" },
  ],
  Agriculture: [
    { name: "कृषि अर्थशास्त्र (Agri Economics)", icon: "📈" },
    { name: "उद्यमिता विकास (Entrepreneurship)", icon: "💼" },
  ],
  General: [
    { name: "कंप्यूटर / IT", icon: "💻" },
    { name: "चित्रकला (Drawing/Painting)", icon: "🎨" },
  ],
};

const getOfficialBookParts = (className: string, subjectId: string, subjectName: string): BookPart[] => {
  const sId = subjectId.toLowerCase();
  const sName = subjectName.toLowerCase();

  if (className === "Class 9th" && sId.includes("math")) {
    return [
      { part_label: "भाग 1", title: "गणित मंजरी (भाग 1)", subtitle: "NCERT Class 9th Mathematics Part 1", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भाग 2", title: "गणित मंजरी (भाग 2)", subtitle: "NCERT Class 9th Mathematics Part 2", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 9th" && sId.includes("soc")) {
    return [
      { part_label: "भाग 1", title: "समाज का अध्ययन (भाग 1)", subtitle: "NCERT Class 9th Social Science Part 1", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भाग 2", title: "समाज का अध्ययन (भाग 2)", subtitle: "NCERT Class 9th Social Science Part 2", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 10th" && sId.includes("soc")) {
    return [
      { part_label: "इतिहास", title: "भारत और समकालीन विश्व - II", subtitle: "NCERT Class 10th History", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भूगोल", title: "समकालीन भारत - II", subtitle: "NCERT Class 10th Geography", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "राजनीति", title: "लोकतांत्रिक राजनीति - II", subtitle: "NCERT Class 10th Political Science", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "अर्थशास्त्र", title: "आर्थिक विकास की समझ", subtitle: "NCERT Class 10th Economics", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 10th" && sName.includes("hindi")) {
    return [
      { part_label: "क्षितिज", title: "क्षितिज (भाग 2)", subtitle: "NCERT Class 10th Hindi Core", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "कृतिका", title: "कृतिका (भाग 2)", subtitle: "NCERT Class 10th Hindi Supplementary", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 10th" && sName.includes("english")) {
    return [
      { part_label: "First Flight", title: "First Flight (Main Course)", subtitle: "NCERT Class 10th English Textbook", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "Footprints", title: "Footprints without Feet", subtitle: "NCERT Class 10th Supplementary Reader", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 12th" && sId.includes("hist")) {
    return [
      { part_label: "भाग 1", title: "भारतीय इतिहास के कुछ विषय (भाग 1)", subtitle: "प्राचीन भारत • हड़प्पा से मौर्य काल", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भाग 2", title: "भारतीय इतिहास के कुछ विषय (भाग 2)", subtitle: "मध्यकालीन भारत • भक्ति-सूफ़ी व मुग़ल", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भाग 3", title: "भारतीय इतिहास के कुछ विषय (भाग 3)", subtitle: "आधुनिक भारत • उपनिवेशवाद व संविधान", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (sId.includes("geo")) {
    return [
      { part_label: "मानव / भौतिक", title: "मुख्य भूगोल पाठ्यपुस्तक", subtitle: `NCERT ${className} भूगोल भाग 1`, download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भारत भूगोल", title: "भारत: पर्यावरण एवं अर्थव्यवस्था", subtitle: `NCERT ${className} भूगोल भाग 2`, download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "प्रायोगिक", title: "भूगोल में प्रयोगात्मक कार्य", subtitle: `NCERT ${className} प्रायोगिक कार्य`, download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if ((className === "Class 11th" || className === "Class 12th") && sName.includes("hindi")) {
    const p = className === "Class 11th" ? "1" : "2";
    return [
      { part_label: "आरोह", title: `आरोह (भाग ${p})`, subtitle: `NCERT ${className} हिंदी मुख्य पाठ्यपुस्तक`, download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "वितान", title: `वितान (भाग ${p})`, subtitle: `NCERT ${className} हिंदी पूरक पाठ्यपुस्तक`, download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 11th" && sName.includes("english")) {
    return [
      { part_label: "Hornbill", title: "Hornbill (Textbook)", subtitle: "NCERT Class 11 English Core Main Course", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "Snapshots", title: "Snapshots (Supplementary)", subtitle: "NCERT Class 11 English Supplementary Reader", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (className === "Class 12th" && sName.includes("english")) {
    return [
      { part_label: "Flamingo", title: "Flamingo (Textbook)", subtitle: "NCERT Class 12 English Core Main Course", download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "Vistas", title: "Vistas (Supplementary)", subtitle: "NCERT Class 12 English Supplementary Reader", download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (sId.includes("phy") || sId.includes("chem") || (className === "Class 12th" && sId.includes("math")) || sId.includes("acc")) {
    return [
      { part_label: "भाग 1", title: `${subjectName} (भाग 1)`, subtitle: `NCERT ${className} भाग 1`, download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भाग 2", title: `${subjectName} (भाग 2)`, subtitle: `NCERT ${className} भाग 2`, download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  if (sId.includes("pol") || sId.includes("eco") || (className === "Class 12th" && sId.includes("bst"))) {
    return [
      { part_label: "भाग 1", title: `${subjectName} (भाग 1)`, subtitle: `NCERT ${className} भाग 1`, download_url: "https://ncert.nic.in/textbook.php" },
      { part_label: "भाग 2", title: `${subjectName} (भाग 2)`, subtitle: `NCERT ${className} भाग 2`, download_url: "https://ncert.nic.in/textbook.php" },
    ];
  }

  return [
    {
      part_label: "ऑफिशियल बुक",
      title: `${subjectName} पाठ्यपुस्तक`,
      subtitle: `NCERT / MP Board आधिकारिक संस्करण (${className})`,
      download_url: "https://ncert.nic.in/textbook.php",
    },
  ];
};

export default function AuthenticCoachingPortal() {
  const params = useParams();
  const router = useRouter();
  const rawId = (params?.id as string) || "shiv-shakti";
  const coachingId = decodeURIComponent(rawId);

  // Cached Info
  const [coachingData, setCoachingData] = useState<{
    name: string;
    address: string;
    logo_url: string;
  }>(() => {
    if (typeof window !== "undefined") {
      const cachedList = localStorage.getItem("losboi_all_coachings");
      if (cachedList) {
        try {
          const list = JSON.parse(cachedList);
          const matched = list.find((c: any) => c.id === coachingId || c.name.toLowerCase().includes(coachingId.toLowerCase()));
          if (matched) {
            return {
              name: matched.name,
              address: matched.address || "Kachhi Gali, Karera",
              logo_url: matched.logo_url || "",
            };
          }
        } catch {}
      }
    }
    return {
      name: coachingId === "shiv-shakti" ? "Shiv Shakti Coaching" : "Coaching Campus",
      address: "Kachhi Gali, Karera",
      logo_url: "",
    };
  });

  const [logoFailed, setLogoFailed] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // STRICT RULE: Only true if verified in current browser session
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"faculty" | "student">("faculty");

  // Navigation Filter States
  const [activeClass, setActiveClass] = useState("Class 9th");
  const [activeStream, setActiveStream] = useState<
    "Arts" | "Maths" | "Biology" | "Commerce" | "Agriculture"
  >("Arts");
  const [activeSubjectId, setActiveSubjectId] = useState("");

  // Database-driven Custom Subjects
  const [customSubjects, setCustomSubjects] = useState<SubjectItem[]>([]);
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [selectedOptionalSubject, setSelectedOptionalSubject] = useState("");

  // Live Database Content Stores
  const [dbBooks, setDbBooks] = useState<BookPart[]>([]);
  const [activeBookIndex, setActiveBookIndex] = useState(0);
  const [dbChapters, setDbChapters] = useState<ChapterItem[]>([]);
  const [loadingChapters, setLoadingChapters] = useState(false);

  // Chapter Modal State
  const [showChapterModal, setShowChapterModal] = useState(false);
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [chNo, setChNo] = useState(1);
  const [chTitle, setChTitle] = useState("");
  const [chAuthor, setChAuthor] = useState("");
  const [chTags, setChTags] = useState("");
  const [chIsFree, setChIsFree] = useState(true);
  const [chEngineType, setChEngineType] = useState<"theory" | "numerical" | "diagram">("theory");
  const [savingChapter, setSavingChapter] = useState(false);

  // 1. Initial Load: Check Session Only
  useEffect(() => {
    async function initPage() {
      // 1. Wipe permanent dirty keys
      localStorage.removeItem("losboi_verified_coaching_admins");
      localStorage.removeItem("losboi_admin_mode_active");

      // Check user session
      const savedSession = localStorage.getItem("losboi_auth_session");
      let isSuperAdmin = false;
      if (savedSession) {
        try {
          const user = JSON.parse(savedSession);
          setCurrentUser(user);
          if (user.class) setActiveClass(user.class);
          if (user.stream && ["Arts", "Maths", "Biology", "Commerce", "Agriculture"].includes(user.stream)) {
            setActiveStream(user.stream);
          }
          if (user.role === "super_admin") {
            isSuperAdmin = true;
          }
        } catch {}
      }

      // Check session storage ONLY for this coaching
      const isSessionVerified = sessionStorage.getItem(`faculty_session_${coachingId}`) === "verified";
      const hasAccess = isSessionVerified || isSuperAdmin;
      setIsVerifiedAdmin(hasAccess);

      // Load Coaching Metadata
      try {
        const { data: cData } = await supabase
          .from("study_coachings")
          .select("name, address, logo_url")
          .eq("id", coachingId)
          .maybeSingle();

        if (cData) {
          setCoachingData({
            name: cData.name || "Coaching Campus",
            address: cData.address || "Kachhi Gali, Karera",
            logo_url: cData.logo_url || "",
          });
        }
      } catch (err) {
        console.error("Coaching fetch error:", err);
      }
    }

    initPage();
  }, [coachingId]);

  // 2. Fetch Custom Optional Subjects from Database
  useEffect(() => {
    async function fetchCustomSubjects() {
      try {
        const { data: subs, error } = await supabase
          .from("study_coaching_subjects")
          .select("*")
          .eq("coaching_id", coachingId)
          .eq("class_name", activeClass);

        if (!error && subs) {
          setCustomSubjects(
            subs.map((s) => ({
              id: s.id,
              name: s.name,
              icon: s.icon,
              class_name: s.class_name,
              stream: s.stream,
              is_custom: true,
            }))
          );
        }
      } catch (err) {
        console.error("Custom subjects fetch error:", err);
      }
    }

    fetchCustomSubjects();
  }, [coachingId, activeClass]);

  const isHigherSecondary = activeClass === "Class 11th" || activeClass === "Class 12th";

  const currentSubjects = useMemo(() => {
    const combined = [...MASTER_CURRICULUM, ...customSubjects];
    return combined.filter((s) => {
      if (s.class_name !== activeClass) return false;
      if (isHigherSecondary) return s.stream === activeStream;
      return true;
    });
  }, [activeClass, activeStream, isHigherSecondary, customSubjects]);

  useEffect(() => {
    if (currentSubjects.length > 0) {
      const exists = currentSubjects.some((s) => s.id === activeSubjectId);
      if (!exists) {
        setActiveSubjectId(currentSubjects[0].id);
      }
    }
  }, [currentSubjects, activeSubjectId]);

  const activeSubject =
    currentSubjects.find((s) => s.id === activeSubjectId) ||
    currentSubjects[0] || {
      id: "general",
      name: "Subject",
      icon: "📚",
      class_name: activeClass,
    };

  // 3. Database Fetch: Master Government Books
  useEffect(() => {
    async function fetchBooks() {
      setActiveBookIndex(0);
      try {
        const { data: books } = await supabase
          .from("study_master_books")
          .select("*")
          .eq("class_name", activeClass)
          .eq("subject_id", activeSubject.id);

        if (books && books.length > 0) {
          setDbBooks(books);
        } else {
          const fallbackParts = getOfficialBookParts(activeClass, activeSubject.id, activeSubject.name);
          setDbBooks(fallbackParts);
        }
      } catch {
        const fallbackParts = getOfficialBookParts(activeClass, activeSubject.id, activeSubject.name);
        setDbBooks(fallbackParts);
      }
    }

    if (activeSubject.id) {
      fetchBooks();
    }
  }, [activeClass, activeSubject.id, activeSubject.name]);

  const activeBook = dbBooks[activeBookIndex] || dbBooks[0] || {
    part_label: "ऑफिशियल बुक",
    title: "Government Book",
    subtitle: `NCERT Official Book (${activeClass})`,
    download_url: "https://ncert.nic.in/textbook.php",
  };

  // 4. Database Fetch: Coaching Chapters
  useEffect(() => {
    async function fetchChapters() {
      setLoadingChapters(true);
      try {
        const { data: chs, error } = await supabase
          .from("study_chapters")
          .select("*")
          .eq("coaching_id", coachingId)
          .eq("class_name", activeClass)
          .eq("subject_id", activeSubject.id)
          .order("chapter_no", { ascending: true });

        if (!error && chs) {
          setDbChapters(chs);
        } else {
          setDbChapters([]);
        }
      } catch (err) {
        console.error("Chapters load error:", err);
        setDbChapters([]);
      } finally {
        setLoadingChapters(false);
      }
    }

    if (activeSubject.id) {
      fetchChapters();
    }
  }, [coachingId, activeClass, activeSubject.id]);

  const streamKey = isHigherSecondary ? activeStream : "General";
  const currentStreamOptionals = STREAM_OPTIONAL_SUBJECTS[streamKey] || STREAM_OPTIONAL_SUBJECTS.General;

  // 5. Add Optional Subject (Database Saved)
  const handleAddOptionalSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetName = selectedOptionalSubject || currentStreamOptionals[0]?.name;
    const foundObj = currentStreamOptionals.find((s) => s.name === targetName);
    if (!foundObj) return;

    const newId = `custom-${Date.now().toString().slice(-5)}`;
    const newSubPayload = {
      id: newId,
      coaching_id: coachingId,
      class_name: activeClass,
      stream: isHigherSecondary ? activeStream : "General",
      name: foundObj.name,
      icon: foundObj.icon,
    };

    try {
      const { error } = await supabase.from("study_coaching_subjects").insert([newSubPayload]);
      if (!error) {
        setCustomSubjects((prev) => [...prev, { ...newSubPayload, is_custom: true }]);
        setActiveSubjectId(newId);
        setShowAddSubjectModal(false);
      } else {
        alert("Database error: " + error.message);
      }
    } catch {
      alert("Subject add karne mein samasya aayi.");
    }
  };

  // 6. Chapter Actions
  const handleOpenAddChapter = () => {
    setEditingChapterId(null);
    setChNo(dbChapters.length + 1);
    setChTitle("");
    setChTags("");
    setChAuthor(currentUser?.name || `${coachingData.name} Faculty`);
    setChIsFree(true);

    const sId = activeSubject.id.toLowerCase();
    if (sId.includes("math") || sId.includes("phy") || sId.includes("acc")) {
      setChEngineType("numerical");
    } else if (sId.includes("bio") || sId.includes("chem") || sId.includes("sci")) {
      setChEngineType("diagram");
    } else {
      setChEngineType("theory");
    }

    setShowChapterModal(true);
  };

  const handleOpenEditChapter = (e: React.MouseEvent, ch: ChapterItem) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingChapterId(ch.id);
    setChNo(ch.chapter_no);
    setChTitle(ch.title);
    setChTags(ch.tags);
    setChAuthor(ch.author);
    setChIsFree(ch.is_free);
    setChEngineType((ch.engine_type as any) || "theory");
    setShowChapterModal(true);
  };

  const handleDeleteChapter = async (e: React.MouseEvent, chapterId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Kya aap is chapter ko delete karna chahte hain?")) return;

    try {
      const { error } = await supabase
        .from("study_chapters")
        .delete()
        .eq("id", chapterId);

      if (!error) {
        setDbChapters((prev) => prev.filter((c) => c.id !== chapterId));
      } else {
        alert("Delete failed: " + error.message);
      }
    } catch {
      alert("Error deleting chapter.");
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chTitle.trim()) return;

    setSavingChapter(true);
    try {
      if (editingChapterId) {
        const { error } = await supabase
          .from("study_chapters")
          .update({
            chapter_no: Number(chNo),
            title: chTitle.trim(),
            author: chAuthor.trim(),
            tags: chTags.trim(),
            is_free: chIsFree,
            engine_type: chEngineType,
          })
          .eq("id", editingChapterId);

        if (!error) {
          setDbChapters((prev) =>
            prev.map((c) =>
              c.id === editingChapterId
                ? {
                    ...c,
                    chapter_no: Number(chNo),
                    title: chTitle.trim(),
                    author: chAuthor.trim(),
                    tags: chTags.trim(),
                    is_free: chIsFree,
                    engine_type: chEngineType,
                  }
                : c
            )
          );
          setShowChapterModal(false);
        } else {
          alert("Update failed: " + error.message);
        }
      } else {
        const newId = `${coachingId}-${activeSubject.id}-ch${chNo}-${Date.now().toString().slice(-4)}`;
        const payload: ChapterItem = {
          id: newId,
          coaching_id: coachingId,
          class_name: activeClass,
          stream: isHigherSecondary ? activeStream : "General",
          subject_id: activeSubject.id,
          chapter_no: Number(chNo),
          title: chTitle.trim(),
          author: chAuthor.trim() || `${coachingData.name} Faculty`,
          tags: chTags.trim() || "Verified Notes • Exam Focused",
          is_free: chIsFree,
          engine_type: chEngineType,
        };

        const { error } = await supabase.from("study_chapters").insert([payload]);

        if (!error) {
          setDbChapters((prev) => [...prev, payload]);
          setShowChapterModal(false);

          router.push(
            `/chapter?id=${newId}&coaching=${coachingId}&class=${encodeURIComponent(
              activeClass
            )}&subject=${activeSubject.id}&engine=${chEngineType}&action=create`
          );
        } else {
          alert("Insert failed: " + error.message);
        }
      }
    } catch {
      alert("Error saving chapter.");
    } finally {
      setSavingChapter(false);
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

  // STRICT RULE: Faculty controls only visible if verified admin AND in faculty view
  const showFacultyControls = isVerifiedAdmin && viewMode === "faculty";

  return (
    <main className="min-h-screen bg-slate-100 pb-24">
      {/* 1. TOP NAVBAR */}
      <header className="sticky top-0 z-30 bg-blue-700 text-white px-4 py-3.5 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link
            href="/coachings"
            className="text-white hover:text-blue-100 text-xs font-black flex items-center gap-1 transition"
          >
            ← Coachings
          </Link>
          <span className="font-black text-sm ml-2 truncate max-w-[180px]">
            {coachingData.name}
          </span>
        </div>

        {/* TEACHER TOGGLE: Only appears if session is verified. Students/Guests see NOTHING */}
        {isVerifiedAdmin && (
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "faculty" ? "student" : "faculty")}
            className={`text-[11px] font-black px-3.5 py-1.5 rounded-full shadow-xs transition flex items-center gap-1.5 cursor-pointer ${
              viewMode === "faculty"
                ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                : "bg-blue-800 text-blue-100 hover:bg-blue-900 border border-blue-600"
            }`}
          >
            <span>{viewMode === "faculty" ? "🛡️ Faculty Mode" : "👤 Student View"}</span>
          </button>
        )}
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-4">
        {/* 2. COACHING INFO CARD (Circle Logo - No Cut) */}
        <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs flex items-center gap-4">
          <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-sm shrink-0 overflow-hidden border-2 border-slate-200 bg-white">
            {coachingData.logo_url && !logoFailed ? (
              <img
                src={coachingData.logo_url}
                alt={coachingData.name}
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <span>{getInitials(coachingData.name)}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">
              {coachingData.name}
            </h1>
            <p className="text-[11.5px] text-slate-500 font-medium truncate mt-0.5">
              📍 {coachingData.address}
            </p>
          </div>
        </div>

        {/* 3. CLASS CHUNEIN */}
        <div className="mt-5">
          <div className="text-[11px] font-black text-slate-600 tracking-wider mb-2">
            CLASS CHUNEIN:
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["Class 9th", "Class 10th", "Class 11th", "Class 12th"].map((cls) => {
              const isSelected = activeClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setActiveClass(cls)}
                  className={`py-2 px-1 text-xs font-black rounded-xl transition text-center shadow-xs cursor-pointer ${
                    isSelected
                      ? "bg-blue-700 text-white shadow-blue-700/20"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. STREAM SELECTOR */}
        {isHigherSecondary && (
          <div className="mt-4 p-3 bg-white border border-blue-200 rounded-2xl shadow-xs">
            <div className="text-[11px] font-black text-blue-900 mb-2 flex items-center justify-between">
              <span>🎯 SELECT STREAM ({activeClass}):</span>
              {currentUser?.stream && currentUser.stream === activeStream && (
                <span className="text-[9.5px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-full">
                  ✔ Enrolled Stream
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {[
                { key: "Arts", label: "🏛️ Arts (कला)" },
                { key: "Maths", label: "📐 Maths (PCM)" },
                { key: "Biology", label: "🧬 Biology (PCB)" },
                { key: "Commerce", label: "💼 Commerce" },
                { key: "Agriculture", label: "🌾 Agriculture" },
              ].map((st) => {
                const isSelected = activeStream === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setActiveStream(st.key as any)}
                    className={`py-2 px-1.5 text-xs font-bold rounded-xl transition text-center cursor-pointer ${
                      isSelected
                        ? "bg-blue-700 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. SUBJECT CHUNEIN */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black text-slate-600 tracking-wider">
              SUBJECT CHUNEIN:
            </span>
            {/* ONLY VISIBLE TO VERIFIED FACULTY IN FACULTY MODE */}
            {showFacultyControls && (
              <button
                type="button"
                onClick={() => {
                  setSelectedOptionalSubject(currentStreamOptionals[0]?.name || "");
                  setShowAddSubjectModal(true);
                }}
                className="text-[10.5px] font-black text-blue-700 hover:text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <span>+</span> Add Optional Subject ({isHigherSecondary ? activeStream : "General"})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {currentSubjects.map((sub) => {
              const isSelected = activeSubjectId === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setActiveSubjectId(sub.id)}
                  className={`py-2 px-3.5 text-xs font-black rounded-xl transition shrink-0 flex items-center gap-1.5 shadow-xs cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-slate-900/20"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span>{sub.icon}</span>
                  <span>{sub.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. BOOKS & PAPERS CARDS */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          {/* Government Book */}
          <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-200">
                  🏛️ Official Portal
                </span>
                <span className="text-[9px] text-slate-400 font-bold">
                  MP Board / NCERT
                </span>
              </div>

              {dbBooks.length > 1 && (
                <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-1 no-scrollbar">
                  {dbBooks.map((bp, idx) => (
                    <button
                      key={bp.id || idx}
                      type="button"
                      onClick={() => setActiveBookIndex(idx)}
                      className={`text-[9.5px] font-bold px-2 py-0.5 rounded-lg transition shrink-0 cursor-pointer ${
                        activeBookIndex === idx
                          ? "bg-emerald-700 text-white shadow-xs"
                          : "bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
                      }`}
                    >
                      {bp.part_label}
                    </button>
                  ))}
                </div>
              )}

              <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                {activeBook.title}
              </h3>
              <p className="text-[10.5px] text-slate-500 mt-1 line-clamp-2 leading-tight">
                {activeBook.subtitle}
              </p>
            </div>

            <a
              href={activeBook.download_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black py-2 px-2 rounded-xl text-center transition block shadow-xs"
            >
              Download {activeBook.part_label} ↗
            </a>
          </div>

          {/* Previous Papers */}
          <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="bg-purple-50 text-purple-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-purple-200">
                  🎯 Board Preparation
                </span>
              </div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                Previous Papers
              </h3>
              <p className="text-[10.5px] text-slate-500 mt-1 line-clamp-2 leading-tight">
                Model & Board Papers for {activeSubject.name}
              </p>
            </div>

            <Link
              href={`/coachings/${coachingId}/papers?class=${encodeURIComponent(
                activeClass
              )}&stream=${encodeURIComponent(
                isHigherSecondary ? activeStream : "General"
              )}&subject=${activeSubject.id}&subjectName=${encodeURIComponent(
                activeSubject.name
              )}`}
              className="mt-4 w-full bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-black py-2 px-2 rounded-xl text-center transition block shadow-xs"
            >
              View Previous Papers →
            </Link>
          </div>
        </div>

        {/* 7. CHAPTERS SECTION */}
        <div className="mt-7 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <span>{activeSubject.icon}</span>
              <span>{activeSubject.name} — Chapters</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {activeClass} {isHigherSecondary ? `(${activeStream})` : ""} ke digital notes
            </p>
          </div>

          {/* CREATE CHAPTER BUTTON: Only visible in Faculty Mode */}
          {showFacultyControls && (
            <button
              type="button"
              onClick={handleOpenAddChapter}
              className="bg-blue-700 hover:bg-blue-800 text-white text-xs font-black px-3.5 py-1.5 rounded-xl shadow-xs transition flex items-center gap-1 cursor-pointer"
            >
              <span>+</span> Create Chapter
            </button>
          )}
        </div>

        {/* 8. CHAPTER CARDS LIST */}
        <div className="mt-3.5 space-y-3">
          {loadingChapters ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 text-xs">
              Chapters load ho rahe hain... ⏳
            </div>
          ) : dbChapters.length > 0 ? (
            dbChapters.map((ch) => (
              <div
                key={ch.id}
                className="bg-white border border-slate-200 rounded-3xl p-4 shadow-xs hover:border-blue-300 transition relative"
              >
                <Link
                  href={`/chapter?id=${ch.id}&coaching=${coachingId}&class=${encodeURIComponent(
                    activeClass
                  )}&subject=${activeSubject.id}&engine=${ch.engine_type || "theory"}`}
                  className="block group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="bg-slate-100 text-slate-700 text-[10px] font-black px-2 py-0.5 rounded-md">
                          Chapter {ch.chapter_no}
                        </span>
                        {ch.is_free ? (
                          <span className="bg-blue-50 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-md border border-blue-100">
                            Free Preview
                          </span>
                        ) : (
                          <span className="bg-amber-50 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-0.5">
                            🔒 VIP Chapter
                          </span>
                        )}
                        {ch.engine_type && (
                          <span className="bg-purple-50 text-purple-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                            Engine: {ch.engine_type}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-black text-slate-900 group-hover:text-blue-700 transition leading-snug">
                        {ch.title}
                      </h3>

                      <p className="text-[11px] font-bold text-amber-700 mt-1 flex items-center gap-1">
                        <span>✍️</span> {ch.author}
                      </p>

                      <p className="text-[10.5px] text-slate-500 font-medium mt-1">
                        {ch.tags}
                      </p>
                    </div>

                    <span className="text-slate-400 group-hover:text-blue-700 font-black text-sm mt-1 transition">
                      →
                    </span>
                  </div>
                </Link>

                {/* EDIT/DELETE: Only visible in Faculty Mode */}
                {showFacultyControls && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleOpenEditChapter(e, ch)}
                      className="text-[11px] font-bold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 transition cursor-pointer"
                    >
                      ✏️ Edit
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteChapter(e, ch.id)}
                      className="text-[11px] font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-200 transition cursor-pointer"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-8 text-center">
              <span className="text-2xl">📝</span>
              <p className="text-slate-500 font-bold text-xs mt-2">
                {activeClass} ke {activeSubject.name} mein abhi koi chapter nahi hai.
              </p>
              {showFacultyControls && (
                <button
                  type="button"
                  onClick={handleOpenAddChapter}
                  className="mt-3 text-xs font-black text-blue-700 bg-blue-50 px-3.5 py-1.5 rounded-xl border border-blue-200 shadow-xs cursor-pointer"
                >
                  + Create First Chapter
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: ADD OPTIONAL SUBJECT */}
      {showAddSubjectModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setShowAddSubjectModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-slate-900 mb-1">
              + ऐच्छिक विषय जोड़ें ({isHigherSecondary ? activeStream : "General"})
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              स्वीकृत सूची में से चुनें (सीधे डेटाबेस में सेव होगा):
            </p>

            <form onSubmit={handleAddOptionalSubject} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  मान्यता प्राप्त विषय *
                </label>
                <select
                  value={selectedOptionalSubject}
                  onChange={(e) => setSelectedOptionalSubject(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600 bg-white font-medium"
                >
                  {currentStreamOptionals.map((sub) => (
                    <option key={sub.name} value={sub.name}>
                      {sub.icon} {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  className="w-1/3 bg-slate-100 text-slate-700 font-bold text-xs py-2 rounded-xl cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-blue-700 hover:bg-blue-800 text-white font-black text-xs py-2 rounded-xl shadow-xs cursor-pointer"
                >
                  डेटाबेस में जोड़ें ✔
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE / EDIT CHAPTER */}
      {showChapterModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setShowChapterModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-slate-900 mb-1">
              {editingChapterId ? "✏️ Edit Chapter" : "+ Create New Chapter"}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {activeClass} • {activeSubject.name}
            </p>

            <form onSubmit={handleSaveChapter} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Chapter Number *
                  </label>
                  <input
                    type="number"
                    value={chNo}
                    onChange={(e) => setChNo(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Access Level
                  </label>
                  <select
                    value={chIsFree ? "free" : "vip"}
                    onChange={(e) => setChIsFree(e.target.value === "free")}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600 bg-white"
                  >
                    <option value="free">Free Preview</option>
                    <option value="vip">VIP Chapter 🔒</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Engine Type (Wiring Module) *
                </label>
                <select
                  value={chEngineType}
                  onChange={(e) => setChEngineType(e.target.value as any)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600 bg-white font-medium"
                >
                  <option value="theory">Theory & Detailed Notes (Arts / Hindi / English)</option>
                  <option value="diagram">Diagrams & MCQs (Biology / Science)</option>
                  <option value="numerical">Formulas & Numericals (Maths / Physics / Commerce)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Chapter Title *
                </label>
                <input
                  type="text"
                  value={chTitle}
                  onChange={(e) => setChTitle(e.target.value)}
                  placeholder="उदा. अध्याय 1: ईंटें, मनके तथा अस्थियाँ"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Faculty Name
                </label>
                <input
                  type="text"
                  value={chAuthor}
                  onChange={(e) => setChAuthor(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Highlights & Summary Tags
                </label>
                <input
                  type="text"
                  value={chTags}
                  onChange={(e) => setChTags(e.target.value)}
                  placeholder="उदा. मैप वर्क • 15 बोर्ड पॉइंट्स • टाइमलाइन"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChapterModal(false)}
                  className="w-1/3 bg-slate-100 text-slate-700 font-bold text-xs py-2 rounded-xl cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={savingChapter}
                  className="w-2/3 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-black text-xs py-2 rounded-xl shadow-xs cursor-pointer"
                >
                  {savingChapter ? "Saving..." : editingChapterId ? "बदलाव सेव करें" : "Create Chapter →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
