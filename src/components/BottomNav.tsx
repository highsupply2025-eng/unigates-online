import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home, BookOpen, Radio, ClipboardList, User, LayoutDashboard,
  Users, Calendar, Award, GraduationCap, Landmark, Bell, KeyRound, LogIn, FileText
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useUserPermissions } from "@/hooks/useUserPermissions";
import { cn } from "@/lib/utils";

type Item = { to: string; labelAr: string; labelEn: string; Icon: any; perm?: string };

const STUDENT: Item[] = [
  { to: "/student/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/student/lectures", labelAr: "المحاضرات", labelEn: "Lectures", Icon: BookOpen, perm: "access_lectures" },
  { to: "/student/live", labelAr: "البث", labelEn: "Live", Icon: Radio, perm: "attend_live" },
  { to: "/student/quizzes", labelAr: "الاختبارات", labelEn: "Quizzes", Icon: ClipboardList, perm: "take_quizzes" },
  { to: "/student/assignments", labelAr: "التكليفات", labelEn: "Tasks", Icon: FileText, perm: "submit_assignments" },
  { to: "/profile", labelAr: "حسابي", labelEn: "Profile", Icon: User },
];

const LECTURER: Item[] = [
  { to: "/lecturer/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/lecturer/dashboard?tab=courses", labelAr: "المحاضرات", labelEn: "Lectures", Icon: BookOpen, perm: "manage_lectures" },
  { to: "/lecturer/dashboard?tab=live", labelAr: "البث", labelEn: "Live", Icon: Radio, perm: "live_stream" },
  { to: "/lecturer/dashboard?tab=quizzes", labelAr: "الاختبارات", labelEn: "Quizzes", Icon: ClipboardList, perm: "create_quizzes" },
  { to: "/lecturer/profile", labelAr: "حسابي", labelEn: "Profile", Icon: User },
];

const INSTITUTION: Item[] = [
  { to: "/institution/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/institution/faculty/add", labelAr: "إضافة", labelEn: "Add", Icon: Users },
  { to: "/institution/profile", labelAr: "المؤسسة", labelEn: "Institution", Icon: Landmark },
];

const LEADERSHIP: Item[] = [
  { to: "/leadership/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/leadership/approvals/lecturer/pending", labelAr: "الموافقات", labelEn: "Approvals", Icon: Bell },
  { to: "/leadership/presence", labelAr: "الحضور", labelEn: "Presence", Icon: Calendar },
  { to: "/leadership/profile", labelAr: "حسابي", labelEn: "Profile", Icon: User },
];

const SCHOOL_STUDENT: Item[] = [
  { to: "/school/student/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/school/student/profile", labelAr: "حسابي", labelEn: "Profile", Icon: User },
];

const SCHOOL_TEACHER: Item[] = [
  { to: "/school/teacher/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/school/teacher/profile", labelAr: "حسابي", labelEn: "Profile", Icon: User },
];

const SCHOOL_ADMIN: Item[] = [
  { to: "/school/dashboard", labelAr: "الرئيسية", labelEn: "Home", Icon: Home },
  { to: "/school/profile", labelAr: "حسابي", labelEn: "Profile", Icon: User },
];

const PUBLIC_APP: Item[] = [
  { to: "/login", labelAr: "دخول", labelEn: "Sign In", Icon: LogIn },
  { to: "/invite", labelAr: "كود الدعوة", labelEn: "Invite", Icon: KeyRound },
  { to: "/signup", labelAr: "تسجيل", labelEn: "Sign Up", Icon: GraduationCap },
];

function pickItems(pathname: string): Item[] {
  if (pathname.startsWith("/student")) return STUDENT;
  if (pathname.startsWith("/lecturer")) return LECTURER;
  if (pathname.startsWith("/institution")) return INSTITUTION;
  if (pathname.startsWith("/leadership")) return LEADERSHIP;
  if (pathname.startsWith("/school/student")) return SCHOOL_STUDENT;
  if (pathname.startsWith("/school/teacher")) return SCHOOL_TEACHER;
  if (pathname.startsWith("/school")) return SCHOOL_ADMIN;
  return PUBLIC_APP;
}

// Routes where the bottom nav should be hidden (welcome screen, auth flows, immersive screens)
const HIDDEN_PREFIXES = [
  "/login", "/signup", "/forgot-password", "/reset-password", "/auth/callback",
  "/choose-plan", "/payment", "/stream/", "/.lovable", "/invite",
];

const BottomNav = () => {
  const { pathname, search } = useLocation();
  const { language, dir } = useLanguage();
  const isRtl = dir === "rtl";
  const [isNative, setIsNative] = useState(false);
  const isStudentPath = pathname.startsWith("/student");
  const { hasPermission } = useUserPermissions(isStudentPath ? "student" : "faculty");

  useEffect(() => {
    import("@capacitor/core").then(({ Capacitor }) => {
      try { setIsNative(Capacitor.isNativePlatform()); } catch { setIsNative(false); }
    }).catch(() => setIsNative(false));
  }, []);

  const items = useMemo(() => {
    const raw = pickItems(pathname);
    return raw.filter((it) => !it.perm || hasPermission(it.perm)).slice(0, 5);
  }, [pathname, hasPermission]);
  const hidden = pathname === "/" || HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  // Only show inside the native app (APK). On the web we keep the existing headers.
  if (!isNative || hidden) return null;

  return (
    <>
      {/* Spacer so page content isn't hidden behind the nav */}
      <div aria-hidden className="h-[calc(64px+env(safe-area-inset-bottom,0px))]" />
      <nav
        dir={isRtl ? "rtl" : "ltr"}
        className="fixed bottom-0 inset-x-0 z-[60] bg-card/95 backdrop-blur-lg border-t border-border shadow-[0_-4px_20px_-4px_rgba(0,0,0,0.15)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="flex items-stretch justify-around max-w-3xl mx-auto px-1 h-16">
          {items.map((it) => {
            const currentFull = pathname + search;
            const active = it.to.includes("?")
              ? currentFull === it.to
              : (pathname === it.to && !search) ||
                (it.to !== "/" && !it.to.includes("?") && pathname.startsWith(it.to + "/"));
            const Icon = it.Icon;
            return (
              <li key={it.to} className="flex-1">
                <Link
                  to={it.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-0.5 w-full h-full text-[10px] font-bold transition-colors touch-manipulation active:scale-95",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <span className="absolute top-0 h-1 w-8 rounded-b-full bg-gradient-to-r from-primary to-primary/70" />
                  )}
                  <span
                    className={cn(
                      "flex items-center justify-center w-9 h-9 rounded-xl transition-all",
                      active
                        ? "bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-md shadow-primary/30 scale-105"
                        : "bg-transparent"
                    )}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className="leading-none truncate max-w-[64px]">
                    {isRtl ? it.labelAr : it.labelEn}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
};

export default BottomNav;
