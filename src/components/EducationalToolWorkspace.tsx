import { useState, useEffect } from "react";
import {
  Calendar, Clock, Users, Plus, Trash2, CheckCircle2, BookOpen,
  FileText, Award, Mic, Sparkles, MessageSquare, Briefcase,
  Download, Star, Send, FolderGit2, ShieldCheck, ExternalLink, Search
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export type EducationalToolId =
  | "office-hours"
  | "projects"
  | "lesson-prep"
  | "behavior"
  | "language-lab"
  | "certificates"
  | "materials"
  | "student-resources"
  | "student-office-hours"
  | "student-language-lab"
  | "student-portfolio"
  | "student-discussions";

interface WorkspaceProps {
  toolId: EducationalToolId;
  userId?: string;
  userName?: string;
  isRtl: boolean;
  courses?: Array<{ id: string; title_ar?: string; title_en?: string }>;
}

interface GenericEntry {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  status?: string;
  notes?: string;
  createdAt: string;
}

export const EducationalToolWorkspace = ({
  toolId,
  userId = "guest",
  userName = "",
  isRtl,
  courses = [],
}: WorkspaceProps) => {
  const storageKey = `ug_edu_tool_${toolId}_${userId}`;
  const [entries, setEntries] = useState<GenericEntry[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Live course attachments for materials / student-resources
  const [courseFiles, setCourseFiles] = useState<any[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Form inputs
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [meta, setMeta] = useState("");
  const [status, setStatus] = useState("active");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setEntries(saved ? JSON.parse(saved) : []);
    } catch {
      setEntries([]);
    }
  }, [storageKey]);

  const persistEntries = (next: GenericEntry[]) => {
    setEntries(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (toolId === "materials" || toolId === "student-resources") {
      (async () => {
        setLoadingFiles(true);
        try {
          const courseIds = courses.map((c) => c.id).filter(Boolean);
          let query = supabase.from("course_attachments").select("*").order("created_at", { ascending: false }).limit(50);
          if (courseIds.length > 0) {
            query = query.in("course_id", courseIds);
          }
          const { data } = await query;
          setCourseFiles(data || []);
        } catch {
          /* ignore */
        } finally {
          setLoadingFiles(false);
        }
      })();
    }
  }, [toolId, courses]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: isRtl ? "حقل مطلوب" : "Required",
        description: isRtl ? "يرجى إدخال العنوان أولاً" : "Please enter a title",
        variant: "destructive",
      });
      return;
    }

    const newItem: GenericEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      subtitle: subtitle.trim(),
      meta: meta.trim(),
      status,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    persistEntries([newItem, ...entries]);
    setTitle("");
    setSubtitle("");
    setMeta("");
    setNotes("");
    toast({
      title: isRtl ? "تمت الإضافة بنجاح" : "Added successfully",
    });
  };

  const handleDeleteEntry = (id: string) => {
    persistEntries(entries.filter((item) => item.id !== id));
    toast({ title: isRtl ? "تم الحذف" : "Removed" });
  };

  const TOOL_META: Record<
    EducationalToolId,
    {
      titleAr: string;
      titleEn: string;
      descAr: string;
      descEn: string;
      Icon: typeof BookOpen;
      gradient: string;
      f1Ar: string;
      f1En: string;
      f2Ar: string;
      f2En: string;
      f3Ar: string;
      f3En: string;
      f4Ar: string;
      f4En: string;
      btnAr: string;
      btnEn: string;
    }
  > = {
    "office-hours": {
      titleAr: "جدول الساعات المكتبية والإرشاد الأكاديمي",
      titleEn: "Office Hours & Academic Advising",
      descAr: "حدد أوقات التفرغ الأسبوعية لاستقبال استشارات الطلاب ومناقشة المقررات والأبحاث",
      descEn: "Set weekly availability slots for student consultations and advising",
      Icon: Clock,
      gradient: "from-cyan-500 to-teal-600",
      f1Ar: "اليوم والموعد (مثال: الإثنين 12:00 - 2:00 ظهراً)",
      f1En: "Day & Time Slot",
      f2Ar: "المكان أو رابط القاعة الافتراضية",
      f2En: "Room or Virtual Link",
      f3Ar: "الحد الأقصى للطلاب / نوع الإرشاد",
      f3En: "Max Students / Advising Type",
      f4Ar: "ملاحظات للطلاب حول الاستشارة",
      f4En: "Notes for students",
      btnAr: "إضافة موعد ساعة مكتبية",
      btnEn: "Add Office Hour Slot",
    },
    projects: {
      titleAr: "إدارة مشاريع التخرج وورش العمل التطبيقية",
      titleEn: "Graduation Projects & Practical Workshops",
      descAr: "متابعة فرق مشاريع التخرج، تقييم المراحل التنفيذية، وإدارة الورش العملية",
      descEn: "Track capstone project teams, milestones, and practical labs",
      Icon: FolderGit2,
      gradient: "from-indigo-500 to-purple-600",
      f1Ar: "اسم المشروع أو الورشة التطبيقية",
      f1En: "Project / Workshop Title",
      f2Ar: "أسماء الطلاب / الفريق المشارك",
      f2En: "Student Team Members",
      f3Ar: "المرحلة الحالية أو نسبة الإنجاز",
      f3En: "Current Milestone / Progress",
      f4Ar: "ملاحظات التقييم والتوجيه الأكاديمي",
      f4En: "Review Notes & Feedback",
      btnAr: "تسجيل مشروع / ورشة",
      btnEn: "Register Project / Workshop",
    },
    "lesson-prep": {
      titleAr: "دفتر التحضير والخطط الدراسية",
      titleEn: "Lesson Preparation Notebook",
      descAr: "إعداد خطط الدروس اليومية، الأهداف التعليمية، واستراتيجيات الشرح للمدارس",
      descEn: "Plan daily lessons, learning objectives, and teaching strategies",
      Icon: BookOpen,
      gradient: "from-amber-500 to-orange-600",
      f1Ar: "عنوان الدرس والوحدة الدراسية",
      f1En: "Lesson & Unit Title",
      f2Ar: "الصف / الفصل الدراسي",
      f2En: "Grade / Class",
      f3Ar: "الأهداف التعليمية واستراتيجية التدريس",
      f3En: "Learning Objectives & Strategy",
      f4Ar: "الوسائل التعليمية والواجب المقترح",
      f4En: "Teaching Aids & Homework",
      btnAr: "حفظ خطة التحضير",
      btnEn: "Save Lesson Plan",
    },
    behavior: {
      titleAr: "سجل السلوك والتواصل مع أولياء الأمور",
      titleEn: "Behavior Log & Parent Communication",
      descAr: "توثيق النقاط التشجيعية والملاحظات السلوكية وإعداد تقارير متابعة لولي الأمر",
      descEn: "Log student behavior notes and parent progress communications",
      Icon: Star,
      gradient: "from-emerald-500 to-green-600",
      f1Ar: "اسم الطالب",
      f1En: "Student Name",
      f2Ar: "نوع الملاحظة (تشجيعي / تنبيه / تواصل ولي أمر)",
      f2En: "Entry Type (Positive / Alert / Parent Note)",
      f3Ar: "المادة / الفصل",
      f3En: "Subject / Class",
      f4Ar: "تفاصيل الملاحظة أو التقرير المرسل لولي الأمر",
      f4En: "Details / Parent Summary",
      btnAr: "إضافة سجل متابعة",
      btnEn: "Add Behavior Entry",
    },
    "language-lab": {
      titleAr: "مختبر المحادثة الصوتية وتحديد المستوى",
      titleEn: "Language Speaking Lab & Placement",
      descAr: "إنشاء تمارين النطق الشفهي، بطاقات المفردات (Flashcards)، وتقييمات المستوى (A1-C2)",
      descEn: "Manage speaking exercises, flashcards, and level placement",
      Icon: Mic,
      gradient: "from-fuchsia-500 to-purple-600",
      f1Ar: "عنوان التمرين الصوتي أو المفردات",
      f1En: "Speaking Exercise / Vocabulary Title",
      f2Ar: "المستوى المستهدف (A1 / A2 / B1 / B2 / C1)",
      f2En: "Target CEFR Level",
      f3Ar: "المهارة (نطق / استماع / محادثة / قواعد)",
      f3En: "Skill Focus",
      f4Ar: "النص التدريبي أو معايير التقييم",
      f4En: "Prompt Text or Rubric",
      btnAr: "إضافة نشاط لغوي",
      btnEn: "Add Language Activity",
    },
    certificates: {
      titleAr: "إصدار وتوثيق الشهادات المهنية والأكاديمية",
      titleEn: "Issue & Verify Certificates",
      descAr: "توليد وتوثيق شهادات إتمام الدورات والورش التدريبية بأرقام تسلسلية",
      descEn: "Generate and verify completion certificates with serial codes",
      Icon: Award,
      gradient: "from-purple-500 to-indigo-600",
      f1Ar: "اسم الطالب / المتدرب المستحق للشهادة",
      f1En: "Recipient Full Name",
      f2Ar: "اسم الدورة / البرنامج التدريبي",
      f2En: "Course / Program Name",
      f3Ar: "التقدير ورمز التوثيق (مثال: امتياز • UG-CERT-2026)",
      f3En: "Grade & Verification Serial",
      f4Ar: "تاريخ الإصدار وملاحظات الاعتماد",
      f4En: "Issue Date & Remarks",
      btnAr: "إصدار وتوثيق الشهادة",
      btnEn: "Issue Certificate",
    },
    materials: {
      titleAr: "مكتبة المذكرات والملازم والمراجع",
      titleEn: "Materials, Notes & Handouts Library",
      descAr: "استعراض وتنظيم كافة المذكرات والملازم وحقائب التدريب المرفوعة للمقررات",
      descEn: "Manage uploaded study sheets, textbooks, and training kits",
      Icon: FileText,
      gradient: "from-blue-500 to-indigo-600",
      f1Ar: "عنوان المذكرة أو المرجع",
      f1En: "Material / Handout Title",
      f2Ar: "المقرر / المادة",
      f2En: "Course / Subject",
      f3Ar: "رابط الملف أو المرجع الخارجي",
      f3En: "Resource URL",
      f4Ar: "وصف المحتوى وملاحظات للطلاب",
      f4En: "Description & Student Notes",
      btnAr: "إضافة مرجع للمكتبة",
      btnEn: "Add Resource",
    },
    "student-resources": {
      titleAr: "مكتبة المذكرات والملخصات الدراسية",
      titleEn: "Study Notes & Resources Library",
      descAr: "تصفح وتحميل جميع المذكرات والملازم وحقائب التدريب الخاصة بمقرراتك",
      descEn: "Browse and download study notes, slides, and training kits",
      Icon: FileText,
      gradient: "from-teal-500 to-emerald-600",
      f1Ar: "حفظ ملخص شخصي",
      f1En: "Save Personal Note",
      f2Ar: "المادة الدراسية",
      f2En: "Subject",
      f3Ar: "التصنيف (ملخص / مرجع / مراجعة)",
      f3En: "Category",
      f4Ar: "ملاحظات المذاكرة",
      f4En: "Study Notes",
      btnAr: "إضافة لمذكراتي",
      btnEn: "Save to My Notes",
    },
    "student-office-hours": {
      titleAr: "حجز الساعات المكتبية واستشارات المحاضر",
      titleEn: "Book Instructor Office Hours",
      descAr: "احجز موعد استشارة أكاديمية فردية مع أستاذ المادة لمناقشة الأسئلة أو المشاريع",
      descEn: "Request 1-on-1 advising sessions with your instructor",
      Icon: Calendar,
      gradient: "from-cyan-500 to-blue-600",
      f1Ar: "اسم الدكتور / المحاضر المطلوب",
      f1En: "Instructor Name",
      f2Ar: "الموعد المقترح (اليوم والساعة)",
      f2En: "Preferred Date & Time",
      f3Ar: "المقرر / موضوع الاستشارة",
      f3En: "Course / Topic",
      f4Ar: "الأسئلة التي ترغب في مناقشتها",
      f4En: "Questions to discuss",
      btnAr: "إرسال طلب حجز الموعد",
      btnEn: "Request Consultation Slot",
    },
    "student-language-lab": {
      titleAr: "مختبر التدريبات الصوتية والمحادثة",
      titleEn: "Language Practice & Audio Lab",
      descAr: "تدرب على المفردات الجديدة، سجل ملاحظات النطق، وتابع تطور مستواك اللغوي",
      descEn: "Practice vocabulary, speaking exercises, and level progress",
      Icon: Mic,
      gradient: "from-fuchsia-500 to-pink-600",
      f1Ar: "الكلمة أو الجملة التدريبية",
      f1En: "Practice Word / Sentence",
      f2Ar: "المعنى / الترجمة",
      f2En: "Meaning / Translation",
      f3Ar: "المستوى اللغوي",
      f3En: "Level",
      f4Ar: "ملاحظات النطق والاستخدام",
      f4En: "Pronunciation & Usage Notes",
      btnAr: "إضافة لبطاقات التدريب",
      btnEn: "Add to Practice Deck",
    },
    "student-portfolio": {
      titleAr: "ملف الأعمال والمشاريع التطبيقية (Portfolio)",
      titleEn: "My Projects Portfolio",
      descAr: "وثّق مشاريعك العملية وأبحاثك وأعمالك التطبيقية في معرض إنجازاتك",
      descEn: "Showcase your practical projects, code, and research",
      Icon: Briefcase,
      gradient: "from-indigo-500 to-teal-600",
      f1Ar: "عنوان المشروع التطبيقي",
      f1En: "Project Title",
      f2Ar: "المهارات والأدوات المستخدمة",
      f2En: "Skills & Tools Used",
      f3Ar: "رابط المشروع أو العرض (URL)",
      f3En: "Project / Demo URL",
      f4Ar: "ملخص الإنجاز والنتائج",
      f4En: "Project Summary & Outcome",
      btnAr: "إضافة لمعرض أعمالي",
      btnEn: "Add to Portfolio",
    },
    "student-discussions": {
      titleAr: "غرفة الأسئلة والمناقشة الأكاديمية",
      titleEn: "Academic Q&A Discussions",
      descAr: "اطرح أسئلتك الدراسية وتبادل الأفكار مع المحاضر وزملائك في المقرر",
      descEn: "Ask course questions and engage in academic discussions",
      Icon: MessageSquare,
      gradient: "from-emerald-500 to-teal-600",
      f1Ar: "عنوان السؤال أو موضوع النقاش",
      f1En: "Question / Topic Title",
      f2Ar: "المقرر الدراسي",
      f2En: "Course Name",
      f3Ar: "الأولوية (عادي / عاجل قبل الامتحان)",
      f3En: "Priority",
      f4Ar: "تفاصيل سؤالك العلمي",
      f4En: "Question Details",
      btnAr: "نشر السؤال في الغرفة",
      btnEn: "Post Question",
    },
  };

  const cfg = TOOL_META[toolId];
  const Icon = cfg.Icon;

  const filteredEntries = entries.filter((e) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.title.toLowerCase().includes(q) ||
      (e.subtitle || "").toLowerCase().includes(q) ||
      (e.notes || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border-2 border-primary/20 bg-card/85 backdrop-blur-xl shadow-lg rounded-3xl overflow-hidden">
        <div className={`h-2 bg-gradient-to-r ${cfg.gradient}`} />
        <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cfg.gradient} text-white flex items-center justify-center shadow-lg shrink-0`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-black text-foreground">
                {isRtl ? cfg.titleAr : cfg.titleEn}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {isRtl ? cfg.descAr : cfg.descEn}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="self-start sm:self-center text-xs font-bold px-3 py-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 me-1.5" />
            {isRtl ? "صفحة مفعلة بصلاحية الإدارة" : "Permission Unlocked"}
          </Badge>
        </CardContent>
      </Card>

      {/* Course Attachments Live Section for Materials / Student Resources */}
      {(toolId === "materials" || toolId === "student-resources") && (
        <Card className="border-2 border-border/80 bg-card/90 rounded-3xl shadow-md">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm sm:text-base font-black flex items-center gap-2">
              <Download className="w-4 h-4 text-primary" />
              {isRtl ? "الملفات والملازم المرفوعة في المقررات" : "Uploaded Course Materials & Handouts"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            {loadingFiles ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                {isRtl ? "جاري تحميل المذكرات..." : "Loading materials..."}
              </p>
            ) : courseFiles.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                {isRtl ? "لا توجد ملفات مرفوعة في المقررات حالياً — يمكنك إضافة روابط ومذكرات أدناه." : "No uploaded course files yet."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {courseFiles.map((file) => (
                  <a
                    key={file.id}
                    href={file.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground truncate group-hover:text-primary">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 uppercase">
                        {file.file_type || "FILE"}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Workspace Grid: Form + Records List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add New Form */}
        <Card className="lg:col-span-5 border-2 border-border/80 bg-card/90 rounded-3xl shadow-lg h-fit">
          <CardHeader className="pb-3 border-b border-border/50">
            <CardTitle className="text-sm sm:text-base font-black flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              {isRtl ? cfg.btnAr : cfg.btnEn}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleAddEntry} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">{isRtl ? cfg.f1Ar : cfg.f1En} *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 rounded-xl text-xs sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">{isRtl ? cfg.f2Ar : cfg.f2En}</Label>
                <Input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="h-10 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">{isRtl ? cfg.f3Ar : cfg.f3En}</Label>
                <Input
                  value={meta}
                  onChange={(e) => setMeta(e.target.value)}
                  className="h-10 rounded-xl text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">{isRtl ? cfg.f4Ar : cfg.f4En}</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="rounded-xl text-xs sm:text-sm"
                />
              </div>

              <Button
                type="submit"
                className={`w-full h-11 rounded-xl font-black text-xs sm:text-sm bg-gradient-to-r ${cfg.gradient} text-white shadow-lg`}
              >
                <Plus className="w-4 h-4 me-1.5" />
                {isRtl ? cfg.btnAr : cfg.btnEn}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Entries List */}
        <Card className="lg:col-span-7 border-2 border-border/80 bg-card/90 rounded-3xl shadow-lg">
          <CardHeader className="pb-3 border-b border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm sm:text-base font-black flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>{isRtl ? "السجلات والأنشطة المحفوظة" : "Saved Entries & Activities"}</span>
              <Badge variant="secondary" className="text-[11px] font-bold">
                {entries.length}
              </Badge>
            </CardTitle>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRtl ? "بحث سريع..." : "Quick search..."}
                className="h-9 ps-8 text-xs rounded-xl"
              />
            </div>
          </CardHeader>
          <CardContent className="p-5">
            {filteredEntries.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
                  <Icon className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-foreground">
                  {isRtl ? "لا توجد سجلات مضافة حتى الآن" : "No entries added yet"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isRtl ? "استخدم النموذج الجانبي لإضافة أول سجل في هذه الصفحة." : "Use the form to add your first entry."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEntries.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-border/80 bg-background/70 hover:border-primary/40 transition-all space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-black text-foreground leading-snug">
                          {item.title}
                        </h4>
                        {item.subtitle && (
                          <p className="text-xs font-semibold text-primary mt-0.5">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteEntry(item.id)}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                        aria-label={isRtl ? "حذف" : "Delete"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    {item.meta && (
                      <Badge variant="outline" className="text-[10px] font-bold">
                        {item.meta}
                      </Badge>
                    )}
                    {item.notes && (
                      <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap pt-1 border-t border-border/40">
                        {item.notes}
                      </p>
                    )}
                    <p className="text-[10px] text-muted-foreground/80">
                      {new Date(item.createdAt).toLocaleString(isRtl ? "ar-EG" : "en-US")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EducationalToolWorkspace;
