import { useEffect, useMemo, useRef, useState } from "react";
import {
  UserPlus,
  ArrowLeft,
  ArrowRight,
  Upload,
  Loader2,
  Save,
  GraduationCap,
  Mail,
  Phone,
  IdCard,
  Calendar,
  MapPin,
  Briefcase,
  BookOpen,
  Users2,
  StickyNote,
  UserRound,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  RefreshCw,
  ShieldCheck,
  Check,
  ChevronsUpDown,
  X,
  Sparkles,
  Building2,
  UserCheck,
  BadgeCheck,
  Lock,
  Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import { generateStrongPassword as _generateStrongPassword } from "@/utils/crypto";
import LanguageSelectorDropdown from "@/components/LanguageSelectorDropdown";
import ugLogo from "@/assets/ug-logo.png";

/* ------------------------------------------------------------------ */
/*  Shared helpers                                                     */
/* ------------------------------------------------------------------ */

export function generateStrongPassword(): string {
  return _generateStrongPassword();
}

export function isStrongPassword(p: string): boolean {
  return (
    p.length >= 8 &&
    /[A-Z]/.test(p) &&
    /[a-z]/.test(p) &&
    /\d/.test(p) &&
    !/\s/.test(p)
  );
}

const _ROLE_OPTIONS_BASE: { value: string; ar: string; en: string }[] = [
  { value: "department_head", ar: "رئيس القسم", en: "Department Head" },
  { value: "teacher", ar: "مدرس", en: "Teacher" },
  { value: "lecturer", ar: "محاضر / مدرس", en: "Lecturer" },
  { value: "teaching_assistant", ar: "مدرس مساعد", en: "Teaching Assistant" },
  { value: "professor", ar: "أستاذ دكتور", en: "Professor" },
  { value: "doctor", ar: "دكتور", en: "Doctor" },
  { value: "assistant_lecturer", ar: "معيد", en: "Assistant Lecturer" },
  { value: "library_manager", ar: "مدير المكتبة", en: "Library Manager" },
];

export const buildRoleOptions = (isCollege: boolean) => [
  { value: "dean", ar: isCollege ? "عميد الكلية" : "مدير المعهد", en: isCollege ? "Dean" : "Director" },
  { value: "vice_dean_postgrad", ar: isCollege ? "وكيل الكلية للدراسات العليا" : "وكيل المعهد للدراسات العليا", en: isCollege ? "Vice Dean - Postgraduate Studies" : "Vice Director - Postgraduate Studies" },
  { value: "vice_dean_students", ar: isCollege ? "وكيل الكلية لشئون الطلاب" : "وكيل المعهد لشئون الطلاب", en: isCollege ? "Vice Dean - Student Affairs" : "Vice Director - Student Affairs" },
  { value: "vice_dean_community", ar: isCollege ? "وكيل الكلية لشئون البيئة وخدمة المجتمع" : "وكيل المعهد لشئون البيئة وخدمة المجتمع", en: isCollege ? "Vice Dean - Environment & Community Service" : "Vice Director - Environment & Community Service" },
  { value: "college_secretary", ar: isCollege ? "أمين الكلية" : "أمين المعهد", en: isCollege ? "College Secretary" : "Institute Secretary" },
  ..._ROLE_OPTIONS_BASE,
];

/** @deprecated Use buildRoleOptions(isCollege) instead. Kept for backward-compat with tests. */
export const ROLE_OPTIONS = buildRoleOptions(true);

/* ------------------------------------------------------------------ */
/*  Permissions & Custom Roles System                                 */
/* ------------------------------------------------------------------ */

export interface PermissionItem {
  id: string;
  scope: "faculty" | "student";
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  pageLabelAr: string;
  pageLabelEn: string;
  institutionHintAr?: string;
  institutionHintEn?: string;
  category: "academic" | "assessment" | "students" | "admin" | "specialized" | "student_access";
  badgeColor?: string;
}

export const PERMISSION_ITEMS: PermissionItem[] = [
  // ==========================================
  // 1. صلاحيات عضو هيئة التدريس (Faculty)
  // ==========================================
  {
    id: "manage_lectures",
    scope: "faculty",
    labelAr: "إنشاء وإدارة المحاضرات",
    labelEn: "Create & Manage Lectures",
    descAr: "إنشاء المقررات والدروس، رفع الفيديوهات، وتنظيم الوحدات التعليمية",
    descEn: "Create lectures, upload videos, and organize curriculum units",
    pageLabelAr: "صفحة: المحاضرات والدروس",
    pageLabelEn: "Page: Lectures Manager",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "academic",
    badgeColor: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  {
    id: "live_stream",
    scope: "faculty",
    labelAr: "البث المباشر التفاعلي",
    labelEn: "Live Streaming Studio",
    descAr: "إطلاق جلسات البث المباشر، مشاركة الشاشة، والسبورة التفاعلية",
    descEn: "Launch live video classes, screen share, and interactive board",
    pageLabelAr: "صفحة: استوديو البث المباشر",
    pageLabelEn: "Page: Live Stream Studio",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "academic",
    badgeColor: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
  },
  {
    id: "manage_assignments",
    scope: "faculty",
    labelAr: "رفع التكليفات والواجبات",
    labelEn: "Assignments & Homework",
    descAr: "رفع الواجبات والتكليفات، تحديد مواعيد التسليم، واستلام الحلول",
    descEn: "Post assignments, set deadlines, and collect submissions",
    pageLabelAr: "صفحة: إدارة التكليفات",
    pageLabelEn: "Page: Assignments",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "assessment",
    badgeColor: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  },
  {
    id: "create_quizzes",
    scope: "faculty",
    labelAr: "رفع الاختبارات وبنوك الأسئلة",
    labelEn: "Create Quizzes & Exams",
    descAr: "إعداد الكويزات، امتحانات ليلة الامتحان، وتحديد المستوى",
    descEn: "Design quizzes, term exams, and question banks",
    pageLabelAr: "صفحة: الاختبارات وبنوك الأسئلة",
    pageLabelEn: "Page: Online Tests",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "assessment",
    badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  {
    id: "upload_materials",
    scope: "faculty",
    labelAr: "مكتبة المذكرات والملازم والمراجع",
    labelEn: "Materials, Notes & Handouts",
    descAr: "رفع الكتب، ملازم المراجعة النهائية، وحقائب التدريب المفتوحة",
    descEn: "Upload textbooks, revision sheets, and training kits",
    pageLabelAr: "صفحة: مكتبة المذكرات والمراجع",
    pageLabelEn: "Page: Materials Library",
    institutionHintAr: "السنتر / الكلية / التدريب",
    institutionHintEn: "Center / College / Training",
    category: "academic",
    badgeColor: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  {
    id: "manage_attendance",
    scope: "faculty",
    labelAr: "رصد الحضور والغياب الذكي",
    labelEn: "Smart Attendance Tracking",
    descAr: "تسجيل حضور المحاضرات والحصص بالباركود أو الكشوفات التلقائية",
    descEn: "Log student attendance via QR/code or session sheets",
    pageLabelAr: "صفحة: كشف الحضور والغياب",
    pageLabelEn: "Page: Attendance",
    institutionHintAr: "السنتر / المدرسة / الكلية",
    institutionHintEn: "Center / School / College",
    category: "academic",
    badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    id: "grade_results",
    scope: "faculty",
    labelAr: "تصحيح ورصد الدرجات الدورية",
    labelEn: "Grading & Periodic Results",
    descAr: "تصحيح الإجابات، شيت درجات الحصص الأسبوعية، واعتماد النتائج",
    descEn: "Grade submissions, weekly quiz sheets, and post results",
    pageLabelAr: "صفحة: نتائج الاختبارات والدرجات",
    pageLabelEn: "Page: Quiz & Exam Results",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "assessment",
    badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  {
    id: "office_hours",
    scope: "faculty",
    labelAr: "الساعات المكتبية والإرشاد الأكاديمي",
    labelEn: "Office Hours & Advising",
    descAr: "فتح مواعيد استشارات فردية وجماعية واستقبال حجوزات الطلاب",
    descEn: "Offer advising slots and manage student consultation bookings",
    pageLabelAr: "صفحة: جدول الساعات المكتبية",
    pageLabelEn: "Page: Office Hours",
    institutionHintAr: "الكلية والمعهد",
    institutionHintEn: "College & Institute",
    category: "specialized",
    badgeColor: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20",
  },
  {
    id: "graduation_projects",
    scope: "faculty",
    labelAr: "مشاريع التخرج وورش العمل التطبيقية",
    labelEn: "Graduation Projects & Workshops",
    descAr: "الإشراف على أبحاث التخرج ومشاريع المتدربين العملية وتقييمها",
    descEn: "Supervise capstone projects, research drafts, and practical labs",
    pageLabelAr: "صفحة: مشاريع التخرج والورش",
    pageLabelEn: "Page: Projects & Workshops",
    institutionHintAr: "الكلية / مركز التدريب",
    institutionHintEn: "College / Training Center",
    category: "specialized",
    badgeColor: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20",
  },
  {
    id: "lesson_prep",
    scope: "faculty",
    labelAr: "دفتر التحضير والخطط الدراسية",
    labelEn: "Lesson Preparation Notebook",
    descAr: "إعداد أهداف الحصص، توزيع المنهج، واستراتيجيات التدريس",
    descEn: "Prepare daily lesson plans, objectives, and syllabus pacing",
    pageLabelAr: "صفحة: دفتر تحضير الدروس",
    pageLabelEn: "Page: Lesson Prep",
    institutionHintAr: "المدرسة",
    institutionHintEn: "School (K-12)",
    category: "specialized",
    badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  {
    id: "behavior_tracking",
    scope: "faculty",
    labelAr: "سجل السلوك والتواصل مع أولياء الأمور",
    labelEn: "Behavior Log & Parent Reports",
    descAr: "رصد السلوك والملاحظات التربوية وإرسال تقارير لولي الأمر",
    descEn: "Track student behavior notes and send reports to parents",
    pageLabelAr: "صفحة: السلوك وأولياء الأمور",
    pageLabelEn: "Page: Behavior & Parents",
    institutionHintAr: "المدرسة / السنتر",
    institutionHintEn: "School / Center",
    category: "specialized",
    badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  {
    id: "speaking_lab",
    scope: "faculty",
    labelAr: "مختبر المحادثة الصوتية وتحديد المستوى",
    labelEn: "Language Speaking Lab & Placement",
    descAr: "تقييم النطق الشفهي، بنك المفردات (Flashcards)، وتحديد المستوى",
    descEn: "Evaluate speaking recordings, vocabulary banks, and placement",
    pageLabelAr: "صفحة: مختبر اللغات والنطق",
    pageLabelEn: "Page: Language Lab",
    institutionHintAr: "مركز اللغات",
    institutionHintEn: "Language Center",
    category: "specialized",
    badgeColor: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-400 border-fuchsia-500/20",
  },
  {
    id: "issue_certificates",
    scope: "faculty",
    labelAr: "إصدار وتوثيق الشهادات",
    labelEn: "Issue & Verify Certificates",
    descAr: "منح شهادات إتمام الدورات والورش المهنية والدبلومات بـ QR Code",
    descEn: "Generate verified completion certificates and diplomas",
    pageLabelAr: "صفحة: إصدار الشهادات",
    pageLabelEn: "Page: Certificates",
    institutionHintAr: "مركز التدريب / اللغات",
    institutionHintEn: "Training / Language Center",
    category: "assessment",
    badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  {
    id: "view_students",
    scope: "faculty",
    labelAr: "استعراض سجلات وملفات الطلاب",
    labelEn: "View Student Directory",
    descAr: "الاطلاع على قوائم الطلاب والملفات الأكاديمية والشعب",
    descEn: "Access student roster and academic records",
    pageLabelAr: "صفحة: دليل الطلاب وتقييماتهم",
    pageLabelEn: "Page: Student Ratings & Roster",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "students",
    badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    id: "broadcast_messages",
    scope: "faculty",
    labelAr: "إرسال الإعلانات والرسائل الجماعية",
    labelEn: "Broadcast & Messaging",
    descAr: "نشر التنبيهات والإعلانات والتواصل المباشر مع الطلاب والأعضاء",
    descEn: "Send notifications, circulars, and direct messages",
    pageLabelAr: "صفحة: التواصل والمراسلات",
    pageLabelEn: "Page: Messages",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "students",
    badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    id: "manage_schedules",
    scope: "faculty",
    labelAr: "تنظيم الجداول الدراسية والقاعات",
    labelEn: "Manage Schedules & Halls",
    descAr: "إعداد الجداول الأسبوعية، مواعيد الحصص، وجداول الامتحانات",
    descEn: "Organize weekly class timetables and exam schedules",
    pageLabelAr: "صفحة: الجداول الدراسية",
    pageLabelEn: "Page: Schedules",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "admin",
    badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  {
    id: "view_reports",
    scope: "faculty",
    labelAr: "التقارير والإحصائيات الأكاديمية",
    labelEn: "Academic Reports & Analytics",
    descAr: "استخراج تقارير الأداء ومعدلات النجاح والإحصاءات PDF",
    descEn: "Generate performance reports and PDF analytics",
    pageLabelAr: "صفحة: التقارير والإحصاءات",
    pageLabelEn: "Page: Export Reports",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "admin",
    badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },

  // ==========================================
  // 2. صلاحيات الطالب / المتدرب (Student)
  // ==========================================
  {
    id: "access_lectures",
    scope: "student",
    labelAr: "مشاهدة المحاضرات والدروس",
    labelEn: "Watch Lectures & Lessons",
    descAr: "مشاهدة الدروس المسجلة، تدوين الملاحظات، ومتابعة التقدم",
    descEn: "Watch recorded lectures and track course progress",
    pageLabelAr: "صفحة: قاعة المحاضرات",
    pageLabelEn: "Page: Lectures",
    institutionHintAr: "أساسية للطالب",
    institutionHintEn: "Core Student",
    category: "student_access",
    badgeColor: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
  },
  {
    id: "attend_live",
    scope: "student",
    labelAr: "حضور البث المباشر التفاعلي",
    labelEn: "Attend Live Streams",
    descAr: "الانضمام لغرف البث المباشر، الشات التفاعلي، ورفع اليد",
    descEn: "Join live virtual classrooms and interactive sessions",
    pageLabelAr: "صفحة: البث المباشر",
    pageLabelEn: "Page: Live Streams",
    institutionHintAr: "أساسية للطالب",
    institutionHintEn: "Core Student",
    category: "student_access",
    badgeColor: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
  },
  {
    id: "submit_assignments",
    scope: "student",
    labelAr: "أداء وتسليم التكليفات والواجبات",
    labelEn: "Submit Assignments & Homework",
    descAr: "استلام الواجبات، رفع ملفات الحلول، ومراجعة ملاحظات المعلم",
    descEn: "View assignments, upload solutions, and check feedback",
    pageLabelAr: "صفحة: التكليفات والواجبات",
    pageLabelEn: "Page: Assignments",
    institutionHintAr: "أساسية للطالب",
    institutionHintEn: "Core Student",
    category: "student_access",
    badgeColor: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  {
    id: "take_quizzes",
    scope: "student",
    labelAr: "أداء الاختبارات الإلكترونية",
    labelEn: "Take Online Quizzes & Exams",
    descAr: "دخول الاختبارات المؤقتة والكويزات الأسبوعية وتحديد المستوى",
    descEn: "Take timed online exams, quizzes, and placement tests",
    pageLabelAr: "صفحة: الاختبارات",
    pageLabelEn: "Page: Online Tests",
    institutionHintAr: "أساسية للطالب",
    institutionHintEn: "Core Student",
    category: "student_access",
    badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  {
    id: "download_materials",
    scope: "student",
    labelAr: "بنك المذكرات والملخصات والتحميل",
    labelEn: "Download Notes & Study Kits",
    descAr: "تصفح وتحميل الملازم الدراسية، المراجعات، وحقائب التدريب",
    descEn: "Browse and download study notes, slides, and kits",
    pageLabelAr: "صفحة: مكتبة المذكرات والملفات",
    pageLabelEn: "Page: Study Resources",
    institutionHintAr: "مقترحة للطالب",
    institutionHintEn: "Recommended",
    category: "student_access",
    badgeColor: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
  },
  {
    id: "view_results",
    scope: "student",
    labelAr: "سجل الدرجات والنتائج والشهادات",
    labelEn: "Grades, Results & Certificates",
    descAr: "متابعة درجات الاختبارات والتكليفات وتنزيل الشهادات الموثقة",
    descEn: "Track quiz/assignment grades and download certificates",
    pageLabelAr: "صفحة: نتائجي وشهاداتي",
    pageLabelEn: "Page: Results & Certificates",
    institutionHintAr: "مقترحة للطالب",
    institutionHintEn: "Recommended",
    category: "student_access",
    badgeColor: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
  },
  {
    id: "view_schedules",
    scope: "student",
    labelAr: "جدول الحصص والمحاضرات والمواعيد",
    labelEn: "Schedules & Timetable",
    descAr: "عرض جدول المحاضرات الأسبوعي ومواعيد الامتحانات القادمة",
    descEn: "View weekly class schedule and upcoming exam dates",
    pageLabelAr: "صفحة: الجداول الدراسية",
    pageLabelEn: "Page: Schedules",
    institutionHintAr: "مقترحة للطالب",
    institutionHintEn: "Recommended",
    category: "student_access",
    badgeColor: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
  },
  {
    id: "student_office_hours",
    scope: "student",
    labelAr: "حجز الساعات المكتبية والاستشارات",
    labelEn: "Book Office Hours & Advising",
    descAr: "حجز موعد استشارة أكاديمية مع دكتور المادة أو المرشد",
    descEn: "Book 1-on-1 advising sessions with instructors",
    pageLabelAr: "صفحة: استشارات المحاضر",
    pageLabelEn: "Page: Office Hours",
    institutionHintAr: "الكلية والمعهد",
    institutionHintEn: "College & Institute",
    category: "student_access",
    badgeColor: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-500/20",
  },
  {
    id: "student_language_lab",
    scope: "student",
    labelAr: "مختبر التدريبات الصوتية والمحادثة",
    labelEn: "Language Practice & Audio Lab",
    descAr: "تسجيل النطق الصوتي، حفظ المفردات، وسماع تصحيح المعلم",
    descEn: "Record pronunciation exercises and practice vocabulary",
    pageLabelAr: "صفحة: مختبر اللغة والنطق",
    pageLabelEn: "Page: Language Lab",
    institutionHintAr: "مركز اللغات",
    institutionHintEn: "Language Center",
    category: "student_access",
    badgeColor: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-400 border-fuchsia-500/20",
  },
  {
    id: "student_portfolio",
    scope: "student",
    labelAr: "ملف الأعمال والمشاريع (Portfolio)",
    labelEn: "Projects Portfolio",
    descAr: "رفع مشاريع التخرج والتطبيقات العملية وبناء معرض أعمال",
    descEn: "Upload capstone projects and build your portfolio",
    pageLabelAr: "صفحة: معرض مشاريعي",
    pageLabelEn: "Page: My Portfolio",
    institutionHintAr: "التدريب / الكلية",
    institutionHintEn: "Training / College",
    category: "student_access",
    badgeColor: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  },
  {
    id: "student_discussions",
    scope: "student",
    labelAr: "غرفة الأسئلة والمناقشة الأكاديمية",
    labelEn: "Academic Q&A Discussions",
    descAr: "طرح الأسئلة في المقررات والتفاعل مع المحاضر والزملاء",
    descEn: "Ask course questions and discuss with instructors & peers",
    pageLabelAr: "صفحة: منتدى النقاش",
    pageLabelEn: "Page: Discussions",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "student_access",
    badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    id: "student_presence",
    scope: "student",
    labelAr: "إثبات الحضور وتقييم المحاضرين",
    labelEn: "Presence Check-in & Ratings",
    descAr: "تسجيل الحضور الذكي للجلسات وتقييم جودة المحاضرات",
    descEn: "Verify session attendance and submit course ratings",
    pageLabelAr: "صفحة: إثبات الحضور والتقييمات",
    pageLabelEn: "Page: Presence & Ratings",
    institutionHintAr: "مشتركة للجميع",
    institutionHintEn: "All Institutions",
    category: "student_access",
    badgeColor: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
  },
];

export const ROLE_PERMISSION_PRESETS: Record<string, string[]> = {
  dean: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "office_hours",
    "graduation_projects", "issue_certificates", "view_students", "broadcast_messages",
    "manage_schedules", "view_reports",
  ],
  vice_dean_postgrad: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "office_hours",
    "graduation_projects", "issue_certificates", "view_students", "broadcast_messages", "view_reports",
  ],
  vice_dean_students: [
    "manage_attendance", "view_students", "broadcast_messages",
    "manage_schedules", "view_reports", "office_hours",
  ],
  vice_dean_community: [
    "broadcast_messages", "view_students", "view_reports",
  ],
  college_secretary: [
    "manage_attendance", "view_students", "broadcast_messages",
    "manage_schedules", "view_reports",
  ],
  department_head: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "office_hours",
    "graduation_projects", "view_students", "broadcast_messages", "manage_schedules", "view_reports",
  ],
  professor: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "office_hours",
    "graduation_projects", "issue_certificates", "view_students", "broadcast_messages",
  ],
  doctor: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "office_hours",
    "graduation_projects", "view_students", "broadcast_messages",
  ],
  lecturer: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "view_students", "broadcast_messages",
  ],
  teacher: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes",
    "upload_materials", "manage_attendance", "grade_results", "lesson_prep",
    "behavior_tracking", "view_students", "broadcast_messages",
  ],
  teaching_assistant: [
    "manage_lectures", "manage_assignments", "upload_materials", "manage_attendance",
    "grade_results", "office_hours", "view_students",
  ],
  assistant_lecturer: [
    "manage_lectures", "manage_assignments", "upload_materials", "manage_attendance",
    "grade_results", "office_hours", "view_students",
  ],
  library_manager: [
    "upload_materials", "view_students", "broadcast_messages",
  ],
  student: [
    "access_lectures", "attend_live", "submit_assignments", "take_quizzes",
    "download_materials", "view_results", "view_schedules", "student_discussions", "student_presence",
  ],
  custom: [
    "manage_lectures", "live_stream", "manage_assignments", "create_quizzes", "upload_materials",
  ],
};

export function parseNotesWithPermissions(rawNotes?: string | null): {
  customTitle?: string;
  permissions?: string[];
  cleanNotes: string;
} {
  if (!rawNotes) return { cleanNotes: "" };
  try {
    if (rawNotes.startsWith("{") && rawNotes.endsWith("}")) {
      const parsed = JSON.parse(rawNotes);
      return {
        customTitle: parsed.custom_title || parsed.customTitle || undefined,
        permissions: Array.isArray(parsed.permissions) ? parsed.permissions : undefined,
        cleanNotes: parsed.user_notes || parsed.cleanNotes || "",
      };
    }
  } catch {
    /* fallback to plain text notes */
  }
  return { cleanNotes: rawNotes };
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type FacultyFormMode = "admin-add" | "invitation";

export interface FacultyMemberFormData {
  creationMethod?: "invitation" | "direct";
  photoUrl: string;
  fullName: string;
  role: string;
  customTitle?: string;
  permissions?: string[];
  accountCategory?: string;
  dateOfBirth: string;
  gender: string;
  email: string;
  phone: string;
  nationalId: string;
  address: string;
  qualification: string;
  specialization: string;
  hireDate: string;
  notes: string;
  /** admin-add only: temp password chosen by admin */
  tempPassword?: string;
  /** invitation only: password chosen by the invited member */
  password?: string;
  /** invitation only: confirmation */
  confirmPassword?: string;
  /** admin-add student only: comma-separated department codes */
  deptCodesInput?: string;
  /** admin-add student only: selected department IDs */
  selectedDeptIds?: string[];
  /** admin-add faculty only: selected department IDs (primary is first) */
  selectedDepartmentIds?: string[];
  /** admin-add faculty only: primary selected department ID */
  selectedDepartmentId?: string;
}

export type DepartmentOption = { id: string; department_name: string; department_code: string };

interface FacultyMemberFormProps {
  mode: FacultyFormMode;
  isRtl: boolean;
  dir: string;
  saving: boolean;
  onSubmit: (data: FacultyMemberFormData) => void | Promise<void>;
  onCancel: () => void;
  /** Page title override */
  title?: string;
  /** Submit button label override */
  submitLabel?: string;
  /** For invitation mode: pre-selected role */
  invitationRole?: string;
  /** For invitation mode: pre-filled email */
  invitationEmail?: string;
  /** For invitation mode: make role read-only */
  roleReadonly?: boolean;
  /** Available departments for multi-select */
  departments?: DepartmentOption[];
  /** Initial values for editing */
  initialData?: Partial<FacultyMemberFormData>;
  /** When true, tweaks labels for student registration */
  isStudent?: boolean;
  /** Optional element rendered alongside submit button (e.g. payment CTA) */
  paymentButton?: React.ReactNode;
  /** Institution type: "college" or "institute" */
  institutionType?: "college" | "institute";
}

export const FacultyMemberForm = ({
  mode,
  isRtl,
  dir,
  saving,
  onSubmit,
  onCancel,
  title,
  submitLabel,
  invitationRole,
  invitationEmail,
  roleReadonly = false,
  departments = [],
  initialData,
  isStudent = false,
  paymentButton,
  institutionType = "college",
}: FacultyMemberFormProps) => {
  const isCollege = institutionType !== "institute";
  const roleOptions = useMemo(() => buildRoleOptions(isCollege), [isCollege]);

  /* ---------------------------------------------------------------- */
  /*  Form state                                                      */
  /* ---------------------------------------------------------------- */
  const [photoUrl, setPhotoUrl] = useState(initialData?.photoUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fullNameInputRef = useRef<HTMLInputElement>(null);
  const [creationMethod, setCreationMethod] = useState<"invitation" | "direct">("invitation");

  const [fullName, setFullName] = useState(initialData?.fullName ?? "");
  const [role, setRole] = useState(
    initialData?.role ?? invitationRole ?? (isStudent ? "student" : "")
  );
  const [dateOfBirth, setDateOfBirth] = useState(initialData?.dateOfBirth ?? "");
  const [gender, setGender] = useState(initialData?.gender ?? "");
  const [email, setEmail] = useState(initialData?.email ?? invitationEmail ?? "");
  const [phone, setPhone] = useState(initialData?.phone ?? "");
  const [nationalId, setNationalId] = useState(initialData?.nationalId ?? "");
  const [address, setAddress] = useState(initialData?.address ?? "");
  const [qualification, setQualification] = useState(initialData?.qualification ?? "");
  const [specialization, setSpecialization] = useState(initialData?.specialization ?? "");
  const [notes, setNotes] = useState(initialData?.notes ?? "");

  /* admin-add only: temp password */
  const [tempPassword, setTempPassword] = useState(() =>
    mode === "admin-add" ? generateStrongPassword() : ""
  );
  const [showPassword, setShowPassword] = useState(false);

  /* invitation only: passwords */
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showInvitationPassword, setShowInvitationPassword] = useState(false);

  /* admin-add student only: department IDs */
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>(
    initialData?.selectedDeptIds ?? []
  );
  const [deptPopoverOpen, setDeptPopoverOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState("");

  /* admin-add faculty only: multi-department selection */
  const [selectedFacultyDeptIds, setSelectedFacultyDeptIds] = useState<string[]>(
    initialData?.selectedDepartmentIds ?? (initialData?.selectedDepartmentId ? [initialData.selectedDepartmentId] : [])
  );
  const [facultyDeptPopoverOpen, setFacultyDeptPopoverOpen] = useState(false);
  const [facultyDeptSearch, setFacultyDeptSearch] = useState("");

  /* Custom Role Title & Granular Permissions */
  const parsedNotes = useMemo(() => parseNotesWithPermissions(initialData?.notes), [initialData?.notes]);

  const [customTitle, setCustomTitle] = useState<string>(() => {
    if (initialData?.customTitle) return initialData.customTitle;
    if (parsedNotes.customTitle) return parsedNotes.customTitle;
    if (isStudent) return isRtl ? "طالب" : "Student";
    const currentRole = initialData?.role ?? invitationRole ?? "";
    const match = roleOptions.find((r) => r.value === currentRole);
    return match ? (isRtl ? match.ar : match.en) : "";
  });

  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(() => {
    if (initialData?.permissions && initialData.permissions.length > 0) return initialData.permissions;
    if (parsedNotes.permissions && parsedNotes.permissions.length > 0) return parsedNotes.permissions;
    const initialRole = initialData?.role ?? invitationRole ?? (isStudent ? "student" : "doctor");
    return ROLE_PERMISSION_PRESETS[initialRole] || ROLE_PERMISSION_PRESETS.doctor || [];
  });

  const handleRoleSelect = (newRole: string) => {
    setRole(newRole);
    const match = roleOptions.find((r) => r.value === newRole);
    const roleLabel = match ? (isRtl ? match.ar : match.en) : newRole;
    if (!customTitle || customTitle.trim() === "" || roleOptions.some(r => r.ar === customTitle || r.en === customTitle)) {
      setCustomTitle(roleLabel);
    }
    if (ROLE_PERMISSION_PRESETS[newRole]) {
      setSelectedPermissions(ROLE_PERMISSION_PRESETS[newRole]);
    }
  };

  const togglePermission = (permId: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permId) ? prev.filter((p) => p !== permId) : [...prev, permId]
    );
  };

  const applyPermissionPreset = (presetKey: string) => {
    if (presetKey === "all") {
      setSelectedPermissions(PERMISSION_ITEMS.map((p) => p.id));
      return;
    }
    if (presetKey === "none") {
      setSelectedPermissions([]);
      return;
    }
    if (ROLE_PERMISSION_PRESETS[presetKey]) {
      setSelectedPermissions(ROLE_PERMISSION_PRESETS[presetKey]);
    }
  };

  /* Keep role in sync if invitationRole changes */
  useEffect(() => {
    if (invitationRole) setRole(invitationRole);
  }, [invitationRole]);

  /* Keep email in sync if invitationEmail changes */
  useEffect(() => {
    if (invitationEmail) setEmail(invitationEmail);
  }, [invitationEmail]);

  /* ---------------------------------------------------------------- */
  /*  Photo upload handler                                            */
  /* ---------------------------------------------------------------- */
  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: isRtl ? "حجم الملف كبير" : "File too large",
        description: isRtl
          ? "أقصى حجم مسموح به هو 5 ميجابايت"
          : "Maximum allowed file size is 5MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (!rawResult) {
          setUploading(false);
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            let width = img.width;
            let height = img.height;
            const maxDim = 200;

            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const optimizedDataUrl = canvas.toDataURL("image/jpeg", 0.72);
              setPhotoUrl(optimizedDataUrl);
            } else {
              setPhotoUrl(rawResult);
            }
          } catch {
            setPhotoUrl(rawResult);
          }
          setUploading(false);
        };
        img.onerror = () => {
          setPhotoUrl(rawResult);
          setUploading(false);
        };
        img.src = rawResult;
      };
      reader.onerror = () => {
        toast({
          title: isRtl ? "فشل قراءة الصورة" : "Failed to read image",
          variant: "destructive",
        });
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Submit handler                                                  */
  /* ---------------------------------------------------------------- */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const effectiveCustomTitle = customTitle.trim() || (isStudent ? (isRtl ? "طالب" : "Student") : (roleOptions.find(r => r.value === role)?.ar || role));
    const effectiveFullName = fullName.trim() || (isStudent ? (isRtl ? "طالب جديد" : "New Student") : effectiveCustomTitle);

    if (mode === "admin-add" && creationMethod === "direct" && !fullName.trim()) {
      toast({
        title: isRtl ? "حقل مطلوب" : "Required field",
        description: isRtl ? "يرجى إدخال الاسم الكامل" : "Please enter the full name",
        variant: "destructive",
      });
      return;
    }

    if (!isStudent && !role) {
      toast({
        title: isRtl ? "حقل مطلوب" : "Required field",
        description: isRtl ? "يرجى اختيار المسمى الوظيفي" : "Please select a role",
        variant: "destructive",
      });
      return;
    }

    if (isStudent && mode === "admin-add" && departments.length > 0 && selectedDeptIds.length === 0) {
      toast({
        title: isRtl ? "حقل مطلوب" : "Required field",
        description: isRtl ? "يرجى اختيار قسم واحد على الأقل" : "Please select at least one department",
        variant: "destructive",
      });
      return;
    }

    if (mode === "admin-add" && creationMethod === "direct" && !isStrongPassword(tempPassword)) {
      toast({
        title: isRtl ? "كلمة مرور مؤقتة غير صالحة" : "Invalid Temporary Password",
        description: isRtl
          ? "يجب أن تكون كلمة المرور المؤقتة 8 أحرف على الأقل، وتحتوي على حرف كبير وحرف صغير ورقم"
          : "Temporary password must be at least 8 chars and contain uppercase, lowercase and a number",
        variant: "destructive",
      });
      return;
    }

    if (mode === "invitation") {
      if (!isStrongPassword(password)) {
        toast({
          title: isRtl ? "كلمة مرور ضعيفة" : "Weak password",
          description: isRtl
            ? "يجب أن تكون كلمة المرور 8 أحرف على الأقل، وتحتوي على حرف كبير وحرف صغير ورقم"
            : "Password must be at least 8 chars and contain uppercase, lowercase and a number",
          variant: "destructive",
        });
        return;
      }
      if (password !== confirmPassword) {
        toast({
          title: isRtl ? "عدم تطابق" : "Mismatch",
          description: isRtl
            ? "كلمتا المرور غير متطابقتين"
            : "Passwords do not match",
          variant: "destructive",
        });
        return;
      }
    }

    const cleanNotesText = parsedNotes.cleanNotes || notes;
    const notesPayload = JSON.stringify({
      custom_title: effectiveCustomTitle,
      permissions: selectedPermissions,
      user_notes: cleanNotesText.trim(),
    });

    const data: FacultyMemberFormData = {
      creationMethod: mode === "admin-add" ? creationMethod : "invitation",
      photoUrl,
      fullName: effectiveFullName,
      role: isStudent ? "student" : (role || "custom"),
      customTitle: effectiveCustomTitle,
      permissions: selectedPermissions,
      accountCategory: isStudent ? "student" : (role === "dean" || String(role).startsWith("vice_dean") ? "leadership" : "faculty"),
      dateOfBirth,
      gender,
      email: email.trim(),
      phone: phone.trim(),
      nationalId: nationalId.trim(),
      address: address.trim(),
      qualification: qualification.trim(),
      specialization: specialization.trim(),
      hireDate: "",
      notes: notesPayload,
      tempPassword: mode === "admin-add" ? tempPassword : undefined,
      password: mode === "invitation" ? password : undefined,
      confirmPassword: mode === "invitation" ? confirmPassword : undefined,
      selectedDeptIds: isStudent ? selectedDeptIds : undefined,
      selectedDepartmentIds: !isStudent ? selectedFacultyDeptIds : undefined,
      selectedDepartmentId: !isStudent ? selectedFacultyDeptIds[0] : undefined,
    };

    onSubmit(data);
  };

  const labelCls = "flex items-center gap-2 text-xs sm:text-sm font-bold text-foreground";
  const iconCls = "w-4 h-4 text-primary shrink-0";
  const inputCls = "h-11 text-xs sm:text-sm rounded-xl border border-primary/20 bg-background/70 focus:border-primary focus:bg-background transition-all";
  const triggerCls = "h-11 text-xs sm:text-sm rounded-xl border border-primary/20 bg-background/70 font-semibold";

  const pageTitle =
    title ||
    (isStudent
      ? isRtl
        ? "تسجيل وإضافة طالب جديد"
        : "Register New Student"
      : mode === "invitation"
        ? isRtl
          ? "إنشاء حساب العضو"
          : "Create Member Account"
        : isRtl
          ? "إضافة عضو هيئة تدريس"
          : "Add Faculty Member");

  const buttonLabel =
    submitLabel ||
    (mode === "invitation"
      ? isRtl
        ? "إنشاء الحساب"
        : "Create Account"
      : isRtl
        ? "إنشاء الحساب وتحديد الصلاحيات"
        : "Create Account & Set Permissions");

  return (
    <div dir={dir} className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-primary/10 overflow-x-hidden flex flex-col">
      {/* Top Header */}
      <header className="border-b border-primary/20 bg-card/85 backdrop-blur-xl sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden shadow-lg shadow-teal-500/25 p-0.5 bg-gradient-to-br from-teal-400 via-teal-600 to-indigo-600 flex items-center justify-center shrink-0">
              <img src={ugLogo} alt="UNIGATES" className="w-full h-full object-cover rounded-[14px]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-black text-foreground truncate">
                {pageTitle}
              </h1>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-bold truncate">
                {isStudent
                  ? (isRtl ? "إضافة طالب وتعيين الأقسام الأكاديمية" : "Student Enrollment & Department Assignment")
                  : (isRtl ? "تعيين الرتبة الأكاديمية وبيانات الدخول" : "Academic Rank, Department & Credentials Setup")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSelectorDropdown className="h-9 px-2.5 text-xs bg-background/60 border-primary/20" />
            <Button
              size="sm"
              variant="outline"
              className="font-bold text-xs gap-1.5 h-9 rounded-xl border-primary/20"
              onClick={onCancel}
              aria-label={isRtl ? "رجوع" : "Back"}
            >
              {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              <span className="hidden sm:inline">{isRtl ? "إلغاء ورجوع" : "Back"}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Form Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Step 1: Clickable Faculty Titles Grid (Title-First Flow) */}
          {mode === "admin-add" && !isStudent && (
            <div className="p-5 sm:p-6 rounded-3xl border-2 border-primary/25 bg-card/85 backdrop-blur-xl shadow-lg space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                    <Briefcase className="w-4 h-4 stroke-[2.4]" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-foreground">
                      {isRtl
                        ? "1. اختر المسمى الوظيفي أولاً للبدء في إنشاء الحساب"
                        : "1. Choose a Faculty / Staff Title First"}
                    </h2>
                    <p className="text-[11px] text-muted-foreground font-medium">
                      {isRtl
                        ? "اضغط على أي مسمى لتعبئة بيانات الشخص وإنشاء حسابه ثم تحديد صلاحياته"
                        : "Click any title to enter the person's details, create the account, then set permissions"}
                    </p>
                  </div>
                </div>
                {customTitle && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-black self-start sm:self-center">
                    <Check className="w-3.5 h-3.5" />
                    {customTitle}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {[
                  { value: "dean", ar: "عميد / مدير", en: "Dean / Director", emoji: "🏛️" },
                  { value: "doctor", ar: "دكتور", en: "Doctor", emoji: "🎓" },
                  { value: "professor", ar: "أستاذ دكتور", en: "Professor", emoji: "👨‍🏫" },
                  { value: "department_head", ar: "رئيس قسم", en: "Department Head", emoji: "🗂️" },
                  { value: "lecturer", ar: "محاضر", en: "Lecturer", emoji: "🎤" },
                  { value: "teacher", ar: "مدرس / معلم", en: "Teacher", emoji: "📚" },
                  { value: "teaching_assistant", ar: "معيد / مساعد", en: "Teaching Assistant", emoji: "📝" },
                  { value: "librarian", ar: "مدير المكتبة", en: "Librarian", emoji: "📖" },
                  { value: "coordinator", ar: "منسق أكاديمي", en: "Coordinator", emoji: "🧭" },
                  { value: "custom", ar: "مسمى مخصص", en: "Custom Title", emoji: "✏️" },
                ].map((item) => {
                  const isActive =
                    item.value === "custom"
                      ? role === "custom" || (role !== "" && !["dean", "doctor", "professor", "department_head", "lecturer", "teacher", "teaching_assistant", "librarian", "coordinator"].includes(role))
                      : role === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        if (item.value === "custom") {
                          setRole("custom");
                          setCustomTitle("");
                        } else {
                          handleRoleSelect(item.value);
                          setCustomTitle(isRtl ? item.ar : item.en);
                        }
                        if (fullNameInputRef.current) {
                          fullNameInputRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
                          setTimeout(() => fullNameInputRef.current?.focus(), 250);
                        }
                      }}
                      className={`p-3 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                        isActive
                          ? "border-primary bg-primary/15 text-primary shadow-md shadow-primary/15 scale-[1.02]"
                          : "border-border/70 bg-background/60 hover:border-primary/40 hover:bg-primary/5 text-foreground"
                      }`}
                    >
                      <span className="text-xl leading-none">{item.emoji}</span>
                      <span className="text-xs font-black leading-tight">
                        {isRtl ? item.ar : item.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Creation Method Banner */}
          {mode === "admin-add" && (
            <div className="p-4 sm:p-5 rounded-3xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent backdrop-blur-xl shadow-md space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <KeyRound className="w-4 h-4 stroke-[2.4]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-foreground">
                      {isRtl ? "طريقة إنشاء الحساب والتسجيل" : "Account Creation & Registration Method"}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {isRtl
                        ? "اختر ما إذا كنت ترغب في إرسال رابط دعوة بكود مؤقت للشخص، أو تسجيله مباشرة"
                        : "Choose between invitation code link or direct credential setup"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCreationMethod("invitation")}
                  className={`p-3.5 rounded-2xl border-2 text-start transition-all ${
                    creationMethod === "invitation"
                      ? "border-emerald-500 bg-emerald-500/15 shadow-md shadow-emerald-500/10 text-foreground"
                      : "border-border/70 hover:border-border hover:bg-muted/40 text-muted-foreground"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-1.5">
                      🎟️ {isRtl ? "رابط دعوة وكود مؤقت (موصى به)" : "Invite Link & One-Time Code (Recommended)"}
                    </span>
                    {creationMethod === "invitation" && <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />}
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {isRtl
                      ? "تحدد الإدارة المسمى والصلاحيات، ويقوم الشخص بالدخول عبر كود مؤقت لمرة واحدة لتحديد إيميله وكلمة سره ورفع صورته وشهادته."
                      : "Admin sets role & permissions; invitee uses a one-time code to choose email, password, photo, and degree."}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCreationMethod("direct")}
                  className={`p-3.5 rounded-2xl border-2 text-start transition-all ${
                    creationMethod === "direct"
                      ? "border-primary bg-primary/10 shadow-md shadow-primary/10 text-foreground"
                      : "border-border/70 hover:border-border hover:bg-muted/40 text-muted-foreground"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-1.5">
                      ⚡ {isRtl ? "إنشاء فوري بكلمة مرور مؤقتة" : "Direct Admin Creation"}
                    </span>
                    {creationMethod === "direct" && <Check className="w-4 h-4 text-primary stroke-[3]" />}
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {isRtl
                      ? "تقوم الإدارة بإدخال البريد الإلكتروني وكلمة المرور المؤقتة يدوياً الآن."
                      : "Admin manually provides email and temporary password upfront."}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Top Avatar Upload Card */}
          <div className="p-6 rounded-3xl border-2 border-primary/20 bg-card/80 backdrop-blur-xl shadow-lg text-center relative overflow-hidden flex flex-col items-center justify-center gap-3">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl p-0.5 bg-gradient-to-br from-primary via-teal-500 to-indigo-600 shadow-xl shadow-primary/25 flex items-center justify-center overflow-hidden">
                {photoUrl ? (
                  <img src={photoUrl} alt={fullName || "photo"} className="w-full h-full object-cover rounded-[22px]" />
                ) : (
                  <div className="w-full h-full rounded-[22px] bg-muted/90 flex items-center justify-center text-primary/70">
                    <UserRound className="w-10 h-10" strokeWidth={1.8} />
                  </div>
                )}
              </div>
              <span className="absolute -top-1 -end-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-teal-500" />
              </span>
            </div>

            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoChange} />

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="font-bold text-xs h-9 px-3.5 rounded-xl border-primary/30 shadow-xs gap-1.5"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-primary" />}
                <span>{isRtl ? "رفع صورة شخصية" : "Upload Photo"}</span>
              </Button>

              {photoUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 px-2.5 text-xs text-destructive hover:bg-destructive/10 rounded-xl"
                  onClick={() => setPhotoUrl("")}
                >
                  <X className="w-3.5 h-3.5 me-1" />
                  <span>{isRtl ? "حذف" : "Remove"}</span>
                </Button>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground font-medium">
              {isRtl ? "صيغة JPG أو PNG (الحد الأقصى 2 ميجابايت)" : "JPG or PNG format (Max 2MB)"}
            </p>
          </div>

          {/* Section 1: Personal & Identity Details */}
          <div className="p-5 sm:p-6 rounded-3xl border-2 border-primary/20 bg-card/80 backdrop-blur-xl shadow-lg space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-foreground">
                  {isRtl ? "1. البيانات الشخصية والتعريفية" : "1. Personal & Contact Information"}
                </h2>
                <p className="text-[11px] text-muted-foreground font-medium">
                  {isRtl ? "الاسم الرباعي، معلومات الاتصال، وبيانات الهوية" : "Full name, contact info, and identity data"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <UserRound className={iconCls} />
                  <span>{isRtl ? "الاسم الكامل" : "Full Name"}</span>
                  <span className="text-destructive font-black">*</span>
                </Label>
                <Input
                  ref={fullNameInputRef}
                  className={inputCls}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isRtl ? "الاسم رباعي بالكامل" : "Full four-part name"}
                  required
                />
              </div>

              {/* Date of Birth */}
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <Calendar className={iconCls} />
                  <span>{isRtl ? "تاريخ الميلاد" : "Date of Birth"}</span>
                </Label>
                <Input
                  className={inputCls}
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <Users2 className={iconCls} />
                  <span>{isRtl ? "النوع" : "Gender"}</span>
                </Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger className={triggerCls}>
                    <SelectValue placeholder={isRtl ? "اختر النوع" : "Select Gender"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{isRtl ? "ذكر" : "Male"}</SelectItem>
                    <SelectItem value="female">{isRtl ? "أنثى" : "Female"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* National ID */}
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <IdCard className={iconCls} />
                  <span>{isRtl ? "الرقم القومي / رقم الجواز" : "National ID / Passport"}</span>
                </Label>
                <Input
                  className={inputCls}
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder={isRtl ? "الرقم القومي المكون من 14 رقم" : "National ID or Passport number"}
                  maxLength={20}
                  dir="ltr"
                />
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <Mail className={iconCls} />
                  <span>{isRtl ? "البريد الإلكتروني" : "Email Address"}</span>
                </Label>
                <Input
                  className={inputCls}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  dir="ltr"
                  readOnly={mode === "invitation" && !!invitationEmail}
                />
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <Phone className={iconCls} />
                  <span>{isRtl ? "رقم الهاتف" : "Phone Number"}</span>
                </Label>
                <Input
                  className={inputCls}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  dir="ltr"
                />
              </div>

              {/* Address */}
              <div className="space-y-1.5 md:col-span-2">
                <Label className={labelCls}>
                  <MapPin className={iconCls} />
                  <span>{isRtl ? "العنوان السكني" : "Residential Address"}</span>
                </Label>
                <Input
                  className={inputCls}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isRtl ? "المدينة، المحافظة، العنوان بالتفصيل" : "City, Governorate, Street address"}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Academic Role & Departments */}
          {!isStudent && (
            <div className="p-5 sm:p-6 rounded-3xl border-2 border-primary/20 bg-card/80 backdrop-blur-xl shadow-lg space-y-4">
              <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
                <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-foreground">
                    {isRtl ? "2. المسمى والرتبة الأكاديمية والأقسام" : "2. Academic Rank & Departments"}
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {isRtl ? "تحديد المنصب الأكاديمي وربطه بالأقسام العلمية" : "Assign academic role and department affiliations"}
                  </p>
                </div>
              </div>

              {/* Quick Role Selection Chips */}
              {!roleReadonly && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-muted-foreground me-1">
                    {isRtl ? "اختيار سريع للمنصب:" : "Quick Role:"}
                  </span>
                  {[
                    { val: "dean", ar: isCollege ? "🏛️ عميد الكلية" : "🏛️ مدير المعهد", en: "Dean" },
                    { val: "doctor", ar: "👨‍🏫 دكتور", en: "Doctor" },
                    { val: "professor", ar: "🎓 أستاذ دكتور", en: "Professor" },
                    { val: "department_head", ar: "🏢 رئيس قسم", en: "Dept Head" },
                    { val: "lecturer", ar: "📖 محاضر", en: "Lecturer" },
                    { val: "teacher", ar: "✏️ مدرس / معلم", en: "Teacher" },
                    { val: "teaching_assistant", ar: "💼 معيد / مساعد", en: "Assistant" },
                  ].map((chip) => {
                    const isSelected = role === chip.val;
                    return (
                      <button
                        type="button"
                        key={chip.val}
                        onClick={() => handleRoleSelect(chip.val)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border transition-all ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-background/80 hover:bg-muted text-foreground/80 border-border"
                        }`}
                      >
                        {isRtl ? chip.ar : chip.en}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Role / Job Title */}
                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <Users2 className={iconCls} />
                    <span>{isRtl ? "الفئة والرتبة الأكاديمية" : "Academic Rank / Role"}</span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                  {roleReadonly ? (
                    <div className={`${inputCls} flex items-center px-3 bg-muted/50`}>
                      <span className="text-xs sm:text-sm font-bold">
                        {roleOptions.find((r) => r.value === role)
                          ? isRtl
                            ? roleOptions.find((r) => r.value === role)!.ar
                            : roleOptions.find((r) => r.value === role)!.en
                          : role}
                      </span>
                    </div>
                  ) : (
                    <Select value={role} onValueChange={handleRoleSelect}>
                      <SelectTrigger className={triggerCls}>
                        <SelectValue placeholder={isRtl ? "اختر الفئة أو الرتبة" : "Select Role"} />
                      </SelectTrigger>
                      <SelectContent className="z-50">
                        {roleOptions.map((r) => (
                          <SelectItem key={r.value} value={r.value} className="text-xs sm:text-sm font-bold">
                            {isRtl ? r.ar : r.en}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Custom Role Title Typed by Admin */}
                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <Sparkles className={iconCls} />
                    <span>{isRtl ? "المسمى الوظيفي المكتوب للحساب" : "Custom Typed Title"}</span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                  <Input
                    className={`${inputCls} font-bold text-sm bg-primary/5 focus:bg-background border-primary/30`}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder={isRtl ? "اكتب المسمى (مثال: عميد الكلية / دكتور مادة الجراحة...)" : "Type role title..."}
                    required
                  />
                </div>

                {/* Department Multi-Select for Faculty */}
                {mode === "admin-add" && departments.length > 0 && (
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className={labelCls}>
                      <Building2 className={iconCls} />
                      <span>{isRtl ? "الأقسام التابع لها" : "Assigned Departments"}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">({isRtl ? "اختياري" : "Optional"})</span>
                    </Label>
                    <Popover open={facultyDeptPopoverOpen} onOpenChange={setFacultyDeptPopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={facultyDeptPopoverOpen}
                          className={`${inputCls} justify-between font-normal ${
                            selectedFacultyDeptIds.length === 0 ? "text-muted-foreground" : ""
                          }`}
                        >
                          <span className="truncate text-xs font-bold">
                            {selectedFacultyDeptIds.length > 0
                              ? `${selectedFacultyDeptIds.length} ${isRtl ? "قسم محدد" : "department(s) selected"}`
                              : isRtl
                                ? "اختر الأقسام الأكاديمية..."
                                : "Select departments..."}
                          </span>
                          <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[300px] max-w-md p-3 z-50 bg-card border-2 border-primary/20 shadow-2xl rounded-2xl overflow-hidden" dir={dir}>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border/50 mb-2 focus-within:border-primary/40 transition-colors">
                          <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <input
                            type="text"
                            value={facultyDeptSearch}
                            onChange={(e) => setFacultyDeptSearch(e.target.value)}
                            placeholder={isRtl ? "ابحث عن اسم أو رمز القسم..." : "Search by department name or code..."}
                            className="bg-transparent border-0 outline-none text-xs text-foreground placeholder:text-muted-foreground w-full"
                          />
                          {facultyDeptSearch && (
                            <button type="button" onClick={() => setFacultyDeptSearch("")} className="hover:opacity-70">
                              <X className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                          )}
                        </div>
                        <div className="max-h-60 overflow-y-auto overflow-x-hidden space-y-1 pr-0.5">
                          {departments
                            .filter((dept) =>
                              (dept.department_name || "").toLowerCase().includes(facultyDeptSearch.toLowerCase()) ||
                              (dept.department_code || "").toLowerCase().includes(facultyDeptSearch.toLowerCase())
                            )
                            .map((dept) => {
                              const isSelected = selectedFacultyDeptIds.includes(dept.id);
                              return (
                                <button
                                  type="button"
                                  key={dept.id}
                                  onClick={() => {
                                    setSelectedFacultyDeptIds((prev) =>
                                      isSelected ? prev.filter((id) => id !== dept.id) : [...prev, dept.id]
                                    );
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all text-start ${
                                    isSelected
                                      ? "bg-primary/15 text-primary border border-primary/30"
                                      : "hover:bg-muted/70 text-foreground border border-transparent"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isSelected ? "bg-primary border-primary text-white shadow-xs" : "border-muted-foreground/40 bg-background/50"
                                    }`}>
                                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>
                                    <span className="truncate leading-snug">{dept.department_name}</span>
                                  </div>
                                  {dept.department_code && (
                                    <span className="text-[10px] text-muted-foreground font-mono px-1.5 py-0.5 rounded-md bg-muted/80 border border-border/50 shrink-0">
                                      {dept.department_code}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          {departments.filter((dept) =>
                            (dept.department_name || "").toLowerCase().includes(facultyDeptSearch.toLowerCase()) ||
                            (dept.department_code || "").toLowerCase().includes(facultyDeptSearch.toLowerCase())
                          ).length === 0 && (
                            <p className="text-center text-xs text-muted-foreground py-5 font-medium">
                              {isRtl ? "لا توجد أقسام مطابقة للبحث" : "No matching departments found"}
                            </p>
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>

                    {selectedFacultyDeptIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {departments
                          .filter((d) => selectedFacultyDeptIds.includes(d.id))
                          .map((d) => (
                            <span
                              key={d.id}
                              className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] px-2.5 py-0.5 font-bold"
                            >
                              <span>{d.department_name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedFacultyDeptIds((prev) =>
                                    prev.filter((id) => id !== d.id)
                                  )
                                }
                                className="rounded-full hover:bg-primary/20 p-0.5"
                                aria-label={isRtl ? "إزالة القسم" : "Remove department"}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Department Selector for Students */}
          {isStudent && (
            <div className="p-5 sm:p-6 rounded-3xl border-2 border-primary/20 bg-card/80 backdrop-blur-xl shadow-lg space-y-4">
              <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
                <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-foreground">
                    {isRtl ? "2. القسم الأكاديمي للطالب" : "2. Student Department Assignment"}
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {isRtl ? "اختر القسم أو الأقسام الدراسية التي سينضم إليها الطالب" : "Select departments the student is enrolled in"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Custom Title for Student */}
                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <Sparkles className={iconCls} />
                    <span>{isRtl ? "المسمى المكتوب للحساب (مثال: طالب / متدرب)" : "Custom Student Title"}</span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                  <Input
                    className={`${inputCls} font-bold text-sm bg-primary/5 focus:bg-background border-primary/30`}
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder={isRtl ? "مثال: طالب / متدرب دبلومة / طالب فرقة ثالثة..." : "e.g. Student, Trainee..."}
                    required
                  />
                </div>

                {/* Departments */}
                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <Briefcase className={iconCls} />
                    <span>{isRtl ? "الأقسام الدراسية" : "Departments"}</span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                <Popover open={deptPopoverOpen} onOpenChange={setDeptPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={deptPopoverOpen}
                      className={`${inputCls} justify-between font-normal ${
                        selectedDeptIds.length === 0 ? "text-muted-foreground" : ""
                      }`}
                    >
                      <span className="truncate text-xs font-bold">
                        {selectedDeptIds.length > 0
                          ? `${selectedDeptIds.length} ${isRtl ? "قسم محدد" : "department(s) selected"}`
                          : isRtl
                            ? "اختر الأقسام..."
                            : "Select departments..."}
                      </span>
                      <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[300px] max-w-md p-3 z-50 bg-card border-2 border-primary/20 shadow-2xl rounded-2xl overflow-hidden" dir={dir}>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/60 border border-border/50 mb-2 focus-within:border-primary/40 transition-colors">
                      <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <input
                        type="text"
                        value={deptSearch}
                        onChange={(e) => setDeptSearch(e.target.value)}
                        placeholder={isRtl ? "ابحث عن اسم أو رمز القسم..." : "Search by department name or code..."}
                        className="bg-transparent border-0 outline-none text-xs text-foreground placeholder:text-muted-foreground w-full"
                      />
                      {deptSearch && (
                        <button type="button" onClick={() => setDeptSearch("")} className="hover:opacity-70">
                          <X className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      )}
                    </div>
                    <div className="max-h-60 overflow-y-auto overflow-x-hidden space-y-1 pr-0.5">
                      {departments
                        .filter((dept) =>
                          (dept.department_name || "").toLowerCase().includes(deptSearch.toLowerCase()) ||
                          (dept.department_code || "").toLowerCase().includes(deptSearch.toLowerCase())
                        )
                        .map((dept) => {
                          const isSelected = selectedDeptIds.includes(dept.id);
                          return (
                            <button
                              type="button"
                              key={dept.id}
                              onClick={() => {
                                setSelectedDeptIds((prev) =>
                                  isSelected ? prev.filter((id) => id !== dept.id) : [...prev, dept.id]
                                );
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all text-start ${
                                isSelected
                                  ? "bg-primary/15 text-primary border border-primary/30"
                                  : "hover:bg-muted/70 text-foreground border border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected ? "bg-primary border-primary text-white shadow-xs" : "border-muted-foreground/40 bg-background/50"
                                }`}>
                                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                </div>
                                <span className="truncate leading-snug">{dept.department_name}</span>
                              </div>
                              {dept.department_code && (
                                <span className="text-[10px] text-muted-foreground font-mono px-1.5 py-0.5 rounded-md bg-muted/80 border border-border/50 shrink-0">
                                  {dept.department_code}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      {departments.filter((dept) =>
                        (dept.department_name || "").toLowerCase().includes(deptSearch.toLowerCase()) ||
                        (dept.department_code || "").toLowerCase().includes(deptSearch.toLowerCase())
                      ).length === 0 && (
                        <p className="text-center text-xs text-muted-foreground py-5 font-medium">
                          {isRtl ? "لا توجد أقسام مطابقة للبحث" : "No matching departments found"}
                        </p>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                {selectedDeptIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {departments
                      .filter((d) => selectedDeptIds.includes(d.id))
                      .map((d) => (
                        <span
                          key={d.id}
                          className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] px-2.5 py-0.5 font-bold"
                        >
                          <span>{d.department_name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedDeptIds((prev) =>
                                prev.filter((id) => id !== d.id)
                              )
                            }
                            className="rounded-full hover:bg-primary/20 p-0.5"
                            aria-label={isRtl ? "إزالة القسم" : "Remove department"}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

          {/* Section: Granular Permissions Matrix */}
          <div className="p-5 sm:p-6 rounded-3xl border-2 border-indigo-500/25 bg-card/90 backdrop-blur-xl shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-foreground">
                    {isRtl ? "الصلاحيات والأذونات الممنوحة للحساب" : "Account Permissions & Access Rights"}
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {isRtl
                      ? `حدد بدقة الصلاحيات التي يحتاجها هذا الحساب (${selectedPermissions.length} صلاحية مفعلة حالياً)`
                      : `Select exact privileges for this account (${selectedPermissions.length} granted)`}
                  </p>
                </div>
              </div>

              {/* Quick Presets Toolbar */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-muted-foreground me-1">{isRtl ? "قوالب سريعة:" : "Presets:"}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPermissionPreset("dean")}
                  className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-indigo-500/30 hover:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400"
                >
                  🏛️ {isRtl ? "عميد" : "Dean"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPermissionPreset("doctor")}
                  className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-purple-500/30 hover:bg-purple-500/10 text-purple-700 dark:text-purple-400"
                >
                  👨‍🏫 {isRtl ? "دكتور" : "Doctor"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPermissionPreset("department_head")}
                  className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-amber-500/30 hover:bg-amber-500/10 text-amber-700 dark:text-amber-400"
                >
                  🏢 {isRtl ? "رئيس قسم" : "Head"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPermissionPreset("lecturer")}
                  className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-blue-500/30 hover:bg-blue-500/10 text-blue-700 dark:text-blue-400"
                >
                  🎓 {isRtl ? "محاضر / معلم" : "Lecturer"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPermissionPreset("student")}
                  className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-teal-500/30 hover:bg-teal-500/10 text-teal-700 dark:text-teal-400"
                >
                  📚 {isRtl ? "طالب" : "Student"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => applyPermissionPreset("all")}
                  className="h-7 px-2 text-[10px] font-bold text-muted-foreground hover:text-foreground"
                >
                  {isRtl ? "تحديد الكل" : "Select All"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => applyPermissionPreset("none")}
                  className="h-7 px-2 text-[10px] font-bold text-destructive hover:bg-destructive/10"
                >
                  {isRtl ? "تفريغ" : "Clear"}
                </Button>
              </div>
            </div>

            {/* Permissions Divided into Two Clear Sections: Faculty vs Student */}
            <div className="space-y-6">
              {/* Group 1: Faculty / Staff Permissions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                    <h3 className="text-xs sm:text-sm font-black text-foreground">
                      {isRtl
                        ? "أولاً: صلاحيات عضو هيئة التدريس والهيئة التعليمية (تتحول لصفحات في حساب المحاضر/المعلم)"
                        : "1. Faculty & Teaching Staff Permissions (Unlock Instructor Pages)"}
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    {PERMISSION_ITEMS.filter((p) => p.scope === "faculty" && selectedPermissions.includes(p.id)).length} / {PERMISSION_ITEMS.filter((p) => p.scope === "faculty").length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PERMISSION_ITEMS.filter((p) => p.scope === "faculty").map((perm) => {
                    const isChecked = selectedPermissions.includes(perm.id);
                    return (
                      <div
                        key={perm.id}
                        onClick={() => togglePermission(perm.id)}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all duration-200 select-none ${
                          isChecked
                            ? "bg-primary/10 border-primary shadow-sm"
                            : "bg-background/60 border-border/80 hover:border-primary/40 hover:bg-muted/40"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            isChecked
                              ? "bg-primary border-primary text-white shadow-xs"
                              : "border-muted-foreground/40 bg-background"
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-black text-foreground leading-snug">
                              {isRtl ? perm.labelAr : perm.labelEn}
                            </span>
                            {perm.institutionHintAr && (
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border shrink-0 ${perm.badgeColor || ""}`}>
                                {isRtl ? perm.institutionHintAr : perm.institutionHintEn}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-relaxed line-clamp-2">
                            {isRtl ? perm.descAr : perm.descEn}
                          </p>
                          <div className="pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                              🔗 {isRtl ? perm.pageLabelAr : perm.pageLabelEn}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: Student Permissions */}
              <div className="space-y-3 pt-4 border-t border-border/60">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                    <h3 className="text-xs sm:text-sm font-black text-foreground">
                      {isRtl
                        ? "ثانياً: صلاحيات الطالب / المتدرب (تتحول لصفحات تعليمية في بوابة الطالب)"
                        : "2. Student & Trainee Permissions (Unlock Student Portal Pages)"}
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400">
                    {PERMISSION_ITEMS.filter((p) => p.scope === "student" && selectedPermissions.includes(p.id)).length} / {PERMISSION_ITEMS.filter((p) => p.scope === "student").length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PERMISSION_ITEMS.filter((p) => p.scope === "student").map((perm) => {
                    const isChecked = selectedPermissions.includes(perm.id);
                    return (
                      <div
                        key={perm.id}
                        onClick={() => togglePermission(perm.id)}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all duration-200 select-none ${
                          isChecked
                            ? "bg-teal-500/10 border-teal-500 shadow-sm"
                            : "bg-background/60 border-border/80 hover:border-teal-500/40 hover:bg-muted/40"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            isChecked
                              ? "bg-teal-600 border-teal-600 text-white shadow-xs"
                              : "border-muted-foreground/40 bg-background"
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-black text-foreground leading-snug">
                              {isRtl ? perm.labelAr : perm.labelEn}
                            </span>
                            {perm.institutionHintAr && (
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border shrink-0 ${perm.badgeColor || ""}`}>
                                {isRtl ? perm.institutionHintAr : perm.institutionHintEn}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-relaxed line-clamp-2">
                            {isRtl ? perm.descAr : perm.descEn}
                          </p>
                          <div className="pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                              🔗 {isRtl ? perm.pageLabelAr : perm.pageLabelEn}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Credentials & Access Security */}
          {mode === "admin-add" && (
            <div className="p-5 sm:p-6 rounded-3xl border-2 border-teal-500/30 bg-teal-500/5 backdrop-blur-xl shadow-lg space-y-4">
              <div className="flex items-center gap-2.5 border-b border-teal-500/20 pb-3">
                <div className="w-8 h-8 rounded-xl bg-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-foreground">
                    {isRtl
                      ? isStudent
                        ? "3. الرقم السري المؤقت لتسجيل دخول الطالب"
                        : "3. بيانات الدخول وكلمة المرور المؤقتة"
                      : isStudent
                      ? "3. Student Temporary Password & Credentials"
                      : "3. Login Credentials & Temporary Password"}
                  </h2>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {isRtl
                      ? isStudent
                        ? "رقم سري مؤقت يستخدمه الطالب عند أول تسجيل دخول لتغيير وتعيين كلمة المرور الخاصة به"
                        : "كلمة مرور مؤقتة سيتم تسليمها للعضو لتفعيل حسابه"
                      : "Temporary password provided for initial login and password change"}
                  </p>
                </div>
              </div>

              {creationMethod === "invitation" ? (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/30 flex items-start gap-3.5 text-xs leading-relaxed">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
                    <KeyRound className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div className="space-y-1">
                    <strong className="text-sm font-black text-foreground block">
                      {isRtl ? "✓ التسجيل بواسطة كود الدعوة المؤقت (صالح لمرة واحدة)" : "✓ Single-Use Invitation Code Mode"}
                    </strong>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      {isRtl
                        ? "لا داعي لتعيين كلمة مرور مؤقتة هنا. عند الضغط على 'إنشاء'، سيتم توليد كود دعوة مؤقت ورابط تسجيل مخصص. سيقوم الشخص المدعو بالدخول وتحديد بريده الإلكتروني وكلمة المرور الخاصة به وصورته وآخر شهادة حصل عليها بنفسه."
                        : "No temporary password required here. Clicking 'Create' generates a single-use invite code and link. The invitee will choose their own email, password, photo, and degree certificate."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label className={labelCls}>
                    <Lock className={iconCls} />
                    <span>
                      {isRtl
                        ? isStudent
                          ? "الرقم السري المؤقت للطالب"
                          : "كلمة المرور المؤقتة"
                        : "Temporary Password"}
                    </span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      className={`${inputCls} font-mono tracking-wider flex-1 text-sm font-bold`}
                      type={showPassword ? "text" : "password"}
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      dir="ltr"
                      autoComplete="new-password"
                      spellCheck={false}
                    />
                    <div className="flex gap-1.5 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={isRtl ? "إظهار/إخفاء" : "Show/Hide"}
                        className="h-11 w-11 rounded-xl border-primary/20"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(tempPassword);
                            toast({
                              title: isRtl ? "تم نسخ الرقم السري المؤقت" : "Temporary password copied",
                              description: tempPassword,
                            });
                          } catch {
                            /* ignore */
                          }
                        }}
                        aria-label={isRtl ? "نسخ" : "Copy"}
                        className="h-11 w-11 rounded-xl border-primary/20"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setTempPassword(generateStrongPassword())}
                        aria-label={isRtl ? "توليد رقم سري مؤقت جديد" : "Generate new temporary password"}
                        className="h-11 w-11 rounded-xl border-primary/20 text-teal-600 dark:text-teal-400 hover:text-teal-500"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-[11px] text-muted-foreground flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>
                      {isRtl
                        ? isStudent
                          ? "يجب تزويد الطالب بالبريد الإلكتروني والرقم السري المؤقت. عند أول تسجيل دخول سيُطلب منه إدخال الرقم السري المؤقت وتعيين كلمة سر جديدة لحسابه."
                          : "شارك هذه البيانات مع العضو الآن. سيُطلب منه تغيير كلمة المرور عند أول تسجيل دخول."
                        : "Provide student with email and temporary password. Upon first sign-in, they will be required to change it."}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === "invitation" && (
            <div className="p-5 sm:p-6 rounded-3xl border-2 border-primary/20 bg-card/80 backdrop-blur-xl shadow-lg space-y-4">
              <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
                <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-foreground">
                    {isRtl ? "3. تعيين كلمة المرور للحساب" : "3. Set Account Password"}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <Lock className={iconCls} />
                    <span>{isRtl ? "كلمة المرور" : "Password"}</span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                  <div className="relative flex items-center">
                    <Input
                      className={`${inputCls} pe-10 font-mono tracking-wider`}
                      type={showInvitationPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      dir="ltr"
                      autoComplete="new-password"
                      spellCheck={false}
                    />
                    <button
                      type="button"
                      onClick={() => setShowInvitationPassword((v) => !v)}
                      className="absolute end-3 text-muted-foreground hover:text-foreground"
                    >
                      {showInvitationPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <ShieldCheck className={iconCls} />
                    <span>{isRtl ? "تأكيد كلمة المرور" : "Confirm Password"}</span>
                    <span className="text-destructive font-black">*</span>
                  </Label>
                  <Input
                    className={`${inputCls} font-mono tracking-wider`}
                    type={showInvitationPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    dir="ltr"
                    autoComplete="new-password"
                    spellCheck={false}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 4: Qualifications & Notes */}
          <div className="p-5 sm:p-6 rounded-3xl border-2 border-primary/20 bg-card/80 backdrop-blur-xl shadow-lg space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center text-primary">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-foreground">
                  {isRtl ? "4. المؤهلات والتخصص والملاحظات" : "4. Qualifications & Notes"}
                </h2>
                <p className="text-[11px] text-muted-foreground font-medium">
                  {isRtl ? "المؤهل الدراسي أو العلمي والتخصص والملاحظات الإضافية" : "Academic degree, specialization, and extra notes"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className={labelCls}>
                  <BookOpen className={iconCls} />
                  <span>
                    {isStudent
                      ? isRtl
                        ? "المؤهل أو الفرقة الدراسية"
                        : "Study Level"
                      : isRtl
                        ? "المؤهل العلمي"
                        : "Academic Qualification"}
                  </span>
                </Label>
                <Input
                  className={inputCls}
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder={
                    isStudent
                      ? isRtl
                        ? "مثال: الفرقة الثانية"
                        : "e.g. 2nd year"
                      : isRtl
                        ? "مثال: دكتوراه في هندسة البرمجيات"
                        : "e.g. PhD in Software Engineering"
                  }
                />
              </div>

              {!isStudent && (
                <div className="space-y-1.5">
                  <Label className={labelCls}>
                    <GraduationCap className={iconCls} />
                    <span>{isRtl ? "التخصص الدقيق" : "Specialization"}</span>
                  </Label>
                  <Input
                    className={inputCls}
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder={isRtl ? "مثال: الذكاء الاصطناعي / الشبكات" : "e.g. Artificial Intelligence"}
                  />
                </div>
              )}

              <div className="space-y-1.5 md:col-span-2">
                <Label className={labelCls}>
                  <StickyNote className={iconCls} />
                  <span>{isRtl ? "ملاحظات إدارية إضافية" : "Administrative Notes"}</span>
                </Label>
                <Textarea
                  className="rounded-2xl border border-primary/20 bg-background/70 focus:border-primary text-xs sm:text-sm p-3.5"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isRtl ? "أي ملاحظات إضافية خاصة بالسجل أو التعيين..." : "Any additional notes regarding this record..."}
                  rows={3}
                />
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-4 sm:p-5 rounded-3xl border-2 border-primary/20 bg-card/90 backdrop-blur-xl shadow-xl flex flex-col-reverse sm:flex-row items-center justify-between gap-3 sticky bottom-4 z-20">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full sm:w-auto h-12 px-6 rounded-2xl font-bold text-xs sm:text-sm border-primary/20"
              onClick={onCancel}
              disabled={saving}
            >
              {isRtl ? "إلغاء ورجوع" : "Cancel"}
            </Button>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="submit"
                size="lg"
                disabled={saving}
                className="w-full sm:w-auto h-12 px-8 rounded-2xl font-black text-xs sm:text-sm bg-gradient-to-r from-teal-500 via-emerald-600 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white shadow-xl shadow-teal-500/25 gap-2 transition-all transform hover:scale-[1.01]"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" strokeWidth={2.4} />
                )}
                <span>{buttonLabel}</span>
              </Button>
              {paymentButton}
            </div>
          </div>

        </form>
      </main>
    </div>
  );
};

export default FacultyMemberForm;
