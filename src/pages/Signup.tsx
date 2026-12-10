import { useState, useRef, useEffect } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router-dom";
import { GraduationCap, ChevronLeft, ChevronRight, Loader2, ArrowRight, ArrowLeft, Upload, Camera, X, Globe, Phone, User, BookOpenCheck, Building2, Landmark, Ticket, Eye, EyeOff, Menu, LogIn, School, BookOpen, Sparkles, CheckCircle2, ArrowUpRight, ShieldCheck, Home, Languages, Award } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { invokeCompleteSignup } from "@/integrations/supabase/completeSignupHelper";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSmartBack } from "@/hooks/use-smart-back";
import { getAuthCallbackUrl } from "@/lib/auth-redirect";
import CloudHeader from "@/components/cloud/CloudHeader";
import InstitutionRegistrationForm, { InstitutionKind } from "@/components/InstitutionRegistrationForm";

const countryCodes = [
  { code: "+20", country: "🇪🇬", name: "Egypt" },
  { code: "+966", country: "🇸🇦", name: "Saudi Arabia" },
  { code: "+971", country: "🇦🇪", name: "UAE" },
  { code: "+965", country: "🇰🇼", name: "Kuwait" },
  { code: "+974", country: "🇶🇦", name: "Qatar" },
  { code: "+973", country: "🇧🇭", name: "Bahrain" },
  { code: "+968", country: "🇴🇲", name: "Oman" },
  { code: "+962", country: "🇯🇴", name: "Jordan" },
  { code: "+961", country: "🇱🇧", name: "Lebanon" },
  { code: "+964", country: "🇮🇶", name: "Iraq" },
  { code: "+212", country: "🇲🇦", name: "Morocco" },
  { code: "+216", country: "🇹🇳", name: "Tunisia" },
  { code: "+213", country: "🇩🇿", name: "Algeria" },
  { code: "+218", country: "🇱🇾", name: "Libya" },
  { code: "+249", country: "🇸🇩", name: "Sudan" },
  { code: "+967", country: "🇾🇪", name: "Yemen" },
  { code: "+963", country: "🇸🇾", name: "Syria" },
  { code: "+970", country: "🇵🇸", name: "Palestine" },
  { code: "+1", country: "🇺🇸", name: "USA" },
  { code: "+44", country: "🇬🇧", name: "UK" },
  { code: "+33", country: "🇫🇷", name: "France" },
  { code: "+49", country: "🇩🇪", name: "Germany" },
  { code: "+90", country: "🇹🇷", name: "Turkey" },
];

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;

const courseRoles = [
  { value: "personal" as const, labelAr: "طالب", labelEn: "Student", icon: User },
  { value: "lecturer" as const, labelAr: "محاضر", labelEn: "Lecturer", icon: BookOpenCheck },
];

const registrationGateways = [
  {
    id: "college",
    labelAr: "إدارة كلية جامعية",
    labelEn: "University College Admin",
    badgeAr: "حساب إدارة كلية",
    badgeEn: "College Admin Space",
    descAr: "تسجيل حساب الكلية وتفعيل الصلاحيات للعميد والوكلاء ورؤساء الأقسام مع مساحة سحابية مستقلة",
    descEn: "Register college administration (Dean, Vice Deans, Dept Heads) with dedicated cloud workspace",
    icon: Landmark,
    href: "/signup/college/admin",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    shadow: "shadow-emerald-600/25",
    borderHover: "hover:border-emerald-500/60 hover:shadow-emerald-500/20",
    lightBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
  },
  {
    id: "institute",
    labelAr: "إدارة معهد عالي",
    labelEn: "Higher Institute Admin",
    badgeAr: "حساب إدارة معهد",
    badgeEn: "Institute Admin Space",
    descAr: "تسجيل المعهد العالي مع إدارة متكاملة للمدير والوكلاء والشعب العلمية والمحاضرات",
    descEn: "Register higher institute leadership and departments with full administrative powers",
    icon: Building2,
    href: "/signup/institute/admin",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    shadow: "shadow-emerald-600/25",
    borderHover: "hover:border-emerald-500/60 hover:shadow-emerald-500/20",
    lightBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
  },
  {
    id: "language_center",
    labelAr: "إدارة مركز لغات وترجمة",
    labelEn: "Language & Translation Center Admin",
    badgeAr: "حساب إدارة مركز لغات",
    badgeEn: "Language Center Admin Space",
    descAr: "تسجيل مركز اللغات والترجمة لتقديم دورات اللغات والإعداد لاختبارات IELTS / TOEFL",
    descEn: "Register accredited language center offering language tracks and IELTS/TOEFL exam prep",
    icon: Languages,
    href: "/signup/language-center/admin",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    shadow: "shadow-emerald-600/25",
    borderHover: "hover:border-emerald-500/60 hover:shadow-emerald-500/20",
    lightBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
  },
  {
    id: "training_center",
    labelAr: "إدارة مركز تدريب وأكاديمية",
    labelEn: "Training Center & Academy Admin",
    badgeAr: "حساب إدارة مركز تدريب",
    badgeEn: "Training Center Admin Space",
    descAr: "تسجيل مركز التدريب والأكاديمية لإطلاق البرامج التدريبية والدبلومات المهنية والشهادات",
    descEn: "Register training center & academy to launch accredited diplomas and issue certificates",
    icon: Award,
    href: "/signup/training-center/admin",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    shadow: "shadow-emerald-600/25",
    borderHover: "hover:border-emerald-500/60 hover:shadow-emerald-500/20",
    lightBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
  },
  {
    id: "school",
    labelAr: "إدارة مدرسة تعليمية (K-12)",
    labelEn: "School Administration (K-12)",
    badgeAr: "حساب إدارة مدرسة",
    badgeEn: "School Admin Space",
    descAr: "بيئة رقمية موحدة للإدارة المدرسية، المعلمين، الفصول، المواد، والواجبات المدرسية",
    descEn: "Unified digital campus for school administration, teachers, classrooms, and assignments",
    icon: School,
    href: "/school-registration",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    shadow: "shadow-emerald-600/25",
    borderHover: "hover:border-emerald-500/60 hover:shadow-emerald-500/20",
    lightBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
  },
  {
    id: "tutoring_center",
    labelAr: "إدارة سنتر تعليمي",
    labelEn: "Tutoring Center Admin",
    badgeAr: "حساب إدارة سنتر تعليمي",
    badgeEn: "Tutoring Center Admin Space",
    descAr: "إدارة مجموعات التقوية، الحصص، حجز القاعات، ومتابعة حضور وغياب الطلاب والمذكرات",
    descEn: "Manage tutoring groups, classroom reservations, attendance logs, and study materials",
    icon: BookOpen,
    href: "/signup/tutoring-center/admin",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    shadow: "shadow-emerald-500/25",
    borderHover: "hover:border-emerald-500/60 hover:shadow-emerald-500/20",
    lightBg: "bg-emerald-50/50 dark:bg-emerald-950/20",
  },
];

const Signup = () => {
  const navigate = useNavigate();
  const goBack = useSmartBack();
  const { role: roleParam } = useParams<{ role: string }>();
  const [searchParams] = useSearchParams();
  const deptInviteFromUrl = searchParams.get("dept_invite") || "";
  const roleFromUrl = searchParams.get("role") || "";
  const collegeInviteFromUrl = searchParams.get("invite") || "";
  const typeFromUrl = searchParams.get("type") as InstitutionKind | null;

  const [activeInstitutionKind, setActiveInstitutionKind] = useState<InstitutionKind | null>(
    typeFromUrl && ["college", "institute", "language_center", "training_center", "school", "tutoring_center"].includes(typeFromUrl)
      ? typeFromUrl
      : null
  );
  const [pendingInstitutionKind, setPendingInstitutionKind] = useState<InstitutionKind>("college");

  useEffect(() => {
    if (typeFromUrl && ["college", "institute", "language_center", "training_center", "school", "tutoring_center"].includes(typeFromUrl)) {
      setActiveInstitutionKind(typeFromUrl);
    } else {
      setActiveInstitutionKind(null);
    }
  }, [typeFromUrl]);
  const [isNative, setIsNative] = useState(false);

  useEffect(() => {
    import("@capacitor/core")
      .then(({ Capacitor }) => {
        try { setIsNative(Capacitor.isNativePlatform()); } catch { /* ignore */ }
      })
      .catch(() => {});
  }, []);

  // Redirect dept_invite links to the correct institution signup page
  useEffect(() => {
    const code = deptInviteFromUrl || collegeInviteFromUrl;
    const role = roleFromUrl;
    if (code && role) {
      // Use SECURITY DEFINER RPC to avoid exposing invitation tables
      const checkInstitution = async () => {
        const { data: instRows } = await supabase.rpc("verify_institution_invitation" as any, { _code: code });
        const inst = Array.isArray(instRows) && instRows.length > 0 ? (instRows[0] as any) : null;
        if (inst?.kind === "college") {
          navigate(`/signup/college/${role}?code=${code}`, { replace: true });
          return;
        }
        if (inst?.kind === "institute") {
          navigate(`/signup/institute/${role}?code=${code}`, { replace: true });
          return;
        }
        // Check department_members for dept_invite codes (via secure RPC)
        if (deptInviteFromUrl) {
          const { data: memberRows } = await supabase.rpc("verify_department_invitation" as any, { _code: code });
          const memberData = Array.isArray(memberRows) && memberRows.length > 0 ? (memberRows[0] as any) : null;
          if (memberData?.department_id) {
            const { data: deptData } = await supabase
              .from("departments" as any)
              .select("institution_type")
              .eq("id", memberData.department_id)
              .maybeSingle();
            if (deptData) {
              const instPath = (deptData as any).institution_type === "institute" ? "institute" : "college";
              navigate(`/signup/${instPath}/${role}?code=${code}`, { replace: true });
              return;
            }
          }
        }
      };
      checkInstitution();
    }
  }, []);
  
  const [selectedRole, setSelectedRole] = useState<"personal" | "lecturer" | null>(
    roleParam === "lecturer" || roleFromUrl === "lecturer" ? "lecturer" : roleParam ? "personal" : roleFromUrl === "student" ? "personal" : null
  );
  const role = selectedRole || "personal";
  const isLecturer = role === "lecturer";

  const { t, dir, language, toggleLanguage } = useLanguage();
  const isRtl = dir === "rtl";
  const ArrowIcon = language === "ar" ? ChevronLeft : ChevronRight;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [countryCode, setCountryCode] = useState("+20");
  const [idType, setIdType] = useState<"national_id" | "passport">("national_id");
  const [idNumber, setIdNumber] = useState("");

  const [idPhoto, setIdPhoto] = useState<File | null>(null);
  const [idPhotoPreview, setIdPhotoPreview] = useState<string | null>(null);

  const [uniCert, setUniCert] = useState<File | null>(null);
  const [uniCertPreview, setUniCertPreview] = useState<string | null>(null);

  const [additionalCerts, setAdditionalCerts] = useState<File[]>([]);
  const [additionalCertPreviews, setAdditionalCertPreviews] = useState<string[]>([]);

  const [livePhoto, setLivePhoto] = useState<File | null>(null);
  const [livePhotoPreview, setLivePhotoPreview] = useState<string | null>(null);
  const livePhotoRef = useRef<HTMLInputElement>(null);

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [invitationCode, setInvitationCode] = useState(deptInviteFromUrl || collegeInviteFromUrl);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { toast } = useToast();

  const handleFileSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (f: File | null) => void,
    setPreview: (s: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleMultiFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAdditionalCerts((prev) => [...prev, ...files]);
    setAdditionalCertPreviews((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
  };

  const removeAdditionalCert = (index: number) => {
    setAdditionalCerts((prev) => prev.filter((_, i) => i !== index));
    setAdditionalCertPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadFile = async (file: File, userId: string, folder: string): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("user_id", userId);
    formData.append("folder", folder);

    const { data: { session } } = await supabase.auth.getSession();
    const accessToken = session?.access_token;
    if (!accessToken) throw new Error("Not authenticated");

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/signup-upload`,
      {
        method: "POST",
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      }
    );
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Upload failed");
    return result.path;
  };

  const handleSubmit = async () => {
    const baseFieldsMissing = !selectedRole || !fullName || !email || !password || !phone;
    if (baseFieldsMissing) {
      toast({ title: t.signupPage.errorGeneric, description: t.signupPage.errorFillFields, variant: "destructive" });
      return;
    }
    if (idNumber.trim()) {
      const cleanId = idNumber.trim().toUpperCase();
      const idRegex = /^[A-Z0-9\u0621-\u064A-]{5,15}$/i;
      if (!idRegex.test(cleanId)) {
        toast({ 
          title: t.signupPage.errorGeneric, 
          description: language === "ar" 
            ? "رقم وثيقة إثبات الشخصية (الهوية أو جواز السفر) يجب أن يتكون من 5 إلى 15 حرفاً أو رقماً."
            : "Document number must be between 5 and 15 alphanumeric characters.", 
          variant: "destructive" 
        });
        return;
      }
    }

    if (!PASSWORD_REGEX.test(password)) {
      toast({ title: t.signupPage.errorGeneric, description: t.signupPage.passwordWeak, variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: t.signupPage.errorGeneric, description: t.signupPage.passwordMismatch, variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: getAuthCallbackUrl() },
      });
      if (authError) throw authError;
      const userId = authData.user?.id;
      if (!userId) throw new Error(t.signupPage.errorNoUser);

      let idPhotoUrl: string | undefined;
      let uniCertUrl: string | undefined;
      const additionalCertUrls: string[] = [];
      let livePhotoUrl: string | undefined;

      if (idPhoto) idPhotoUrl = await uploadFile(idPhoto, userId, "id-photo");
      if (uniCert) uniCertUrl = await uploadFile(uniCert, userId, "uni-cert");
      if (livePhoto) livePhotoUrl = await uploadFile(livePhoto, userId, "live-photo");
      for (const cert of additionalCerts) {
        additionalCertUrls.push(await uploadFile(cert, userId, "additional-certs"));
      }

      const isForeign = countryCode !== "+966" || idType === "passport";

      // Use RPC to create profile & role (works without session)
      const { data: rpcResult, error: rpcError } = await invokeCompleteSignup({
        userId,
        role,
        fullName,
        phone: `${countryCode}${phone}`,
        email,
        platform: 'courses',
        idPhotoUrl: idPhotoUrl || null,
        universityCertUrl: uniCertUrl || null,
        additionalCertsUrls: additionalCertUrls,
        livePhotoUrl: livePhotoUrl || null,
        countryCode,
        country: isForeign ? "OTHER" : "SA",
        isForeign,
        idType,
        idNumber: idNumber.trim() || null,
        verificationStatus: isForeign ? "pending_review" : (role === "personal" ? "approved" : "pending_review"),
      });
      if (rpcError) throw rpcError;
      const result = rpcResult as any;
      if (result && !result.success) throw new Error(result.error);

      // Link user to department member if invitation code exists
      if (invitationCode && userId) {
        // Try department invitation code via secure RPC
        const { data: claimResult } = await supabase.rpc("claim_department_invitation" as any, {
          _code: invitationCode,
          _user_id: userId,
        });
        const claimed = claimResult && (claimResult as any).success;

        if (!claimed) {
          // Try college invitation code via secure RPC
          const { data: verifyResult } = await supabase.rpc("verify_invitation_code" as any, { p_code: invitationCode });
          
          if (verifyResult && (verifyResult as any).valid) {
            const result = verifyResult as any;
            await supabase.from("college_members").insert({
              college_id: result.college_id,
              user_id: userId,
              role: result.role,
              invitation_id: result.invitation_id,
            });
          }
        }
      }

      setSubmitted(true);
    } catch (error: any) {
      console.error('Signup failed:', error);
      toast({ title: t.signupPage.errorGeneric, description: language === "ar" ? "حدث خطأ غير متوقع. حاول مرة أخرى." : "An unexpected error occurred. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const pageTitle = isLecturer ? t.signupChoice.lecturerTitle : (language === "ar" ? "حساب شخصي" : "Personal Account");

  return (
    <div className="cloud-site min-h-screen bg-gradient-to-br from-emerald-50/70 via-background to-teal-50/50 text-foreground flex flex-col font-sans" dir={dir}>
      {isNative ? (
        <header className="px-4 py-3 flex items-center justify-between border-b border-border/60 bg-white/80 backdrop-blur-lg sticky top-0 z-30">
          <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="gap-1.5 font-bold text-xs">
            {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{isRtl ? "رجوع" : "Back"}</span>
          </Button>
          <span className="font-black text-sm tracking-tight text-foreground">UNIGATES</span>
          <div className="w-12" />
        </header>
      ) : (
        <CloudHeader />
      )}

      <main className="flex-1 flex items-center justify-center px-4 py-8 md:py-12">
        {activeInstitutionKind ? (
          /* Step 2: Dedicated Unified Institutional Registration Form */
          <div className="max-w-4xl w-full bg-white border border-emerald-500/20 rounded-3xl shadow-2xl shadow-emerald-950/10 p-5 sm:p-8 space-y-6">
            <button
              type="button"
              onClick={() => setActiveInstitutionKind(null)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              <span>{language === "ar" ? "العودة لقائمة المؤسسات التعليمية" : "Back to Institutions List"}</span>
            </button>
            <InstitutionRegistrationForm
              initialKind={activeInstitutionKind}
              onKindChange={setActiveInstitutionKind}
              showKindSelector={false}
            />
          </div>
        ) : !selectedRole ? (
          /* Step 1: Institution Selection List (matching Login split-card design) */
          <div className="max-w-4xl w-full bg-white border border-emerald-500/20 rounded-3xl shadow-2xl shadow-emerald-950/10 overflow-hidden grid grid-cols-1 lg:grid-cols-5">
            {/* Brand Side Panel (Desktop) */}
            <div className="hidden lg:flex lg:col-span-2 flex-col justify-between p-8 bg-gradient-to-br from-emerald-700 via-teal-700 to-cyan-800 text-white relative overflow-hidden">
              <div className="absolute -top-16 -end-16 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-20 -start-16 w-56 h-56 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />

              <div className="relative space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
                  <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 11V21C7 25.4183 10.5817 29 15 29C19.4183 29 23 25.4183 23 21V11" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
                    <path d="M33 14.5C31.2 12.3 28.5 11 25.5 11C20.2533 11 16 15.2533 16 20.5C16 25.7467 20.2533 30 25.5 30C30.1 30 33.5 26.8 33.8 22.2H26.2" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div>
                  <div dir="ltr" className="text-2xl font-black tracking-tight inline-flex items-start">
                    <span>UNIGATES</span>
                    <sup className="text-[10px] font-bold ms-0.5 mt-1 opacity-85">®</sup>
                  </div>
                  <p className="text-xs text-emerald-100/90 font-semibold mt-1">
                    {isRtl ? "مساحة للتعليم. أفق بلا حدود." : "Space to teach. Room to grow."}
                  </p>
                </div>
                <p className="text-sm text-white/90 leading-relaxed pt-2 font-medium">
                  {isRtl
                    ? "أنشئ مساحة تعليمية سحابية مجانية لمؤسستك، وأدر هيئة التدريس والطلاب والمحاضرات المباشرة من مكان واحد."
                    : "Create a free cloud educational workspace for your institution, and manage faculty, students, and live classes."}
                </p>
              </div>

              <div className="relative space-y-2.5 pt-6 border-t border-white/15 text-xs font-bold text-emerald-50">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-300 shrink-0" />
                  <span>{isRtl ? "منصة مجانية 100% للمؤسسات التعليمية" : "100% Free Cloud Platform"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-300 shrink-0" />
                  <span>{isRtl ? "تشكيل حسابات الإدارة وأعضاء هيئة التدريس" : "Custom Admin & Faculty Accounts"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-300 shrink-0" />
                  <span>{isRtl ? "مراجعة واعتماد سريع للوثائق والتراخيص" : "Fast License & Document Verification"}</span>
                </div>
              </div>
            </div>

            {/* Institution List Side */}
            <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-center space-y-5">
              <div className="flex flex-col items-center lg:items-start text-center lg:text-start space-y-2">
                <div className="lg:hidden w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-lg shadow-emerald-700/20">
                  <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 11V21C7 25.4183 10.5817 29 15 29C19.4183 29 23 25.4183 23 21V11" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
                    <path d="M33 14.5C31.2 12.3 28.5 11 25.5 11C20.2533 11 16 15.2533 16 20.5C16 25.7467 20.2533 30 25.5 30C30.1 30 33.5 26.8 33.8 22.2H26.2" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {language === "ar" ? "إنشاء حساب مؤسسة" : "Create Institution Account"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 font-semibold">
                  {language === "ar"
                    ? "اختر نوع المؤسسة من القائمة ثم انتقل لتسجيل البيانات"
                    : "Choose your institution from the list and continue to registration"}
                </p>
              </div>

              <div className="divide-y divide-slate-200/80 rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/40">
                {registrationGateways.map((item) => {
                  const Icon = item.icon;
                  const isSelected = pendingInstitutionKind === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPendingInstitutionKind(item.id as InstitutionKind)}
                      className={`w-full flex items-center justify-between gap-3 p-3.5 text-start transition-all cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50/90 ring-1 ring-inset ring-emerald-500/40"
                          : "hover:bg-white bg-white/70"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20 flex items-center justify-center text-white shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-slate-900 truncate">
                            {language === "ar" ? item.labelAr : item.labelEn}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium line-clamp-1">
                            {language === "ar" ? item.descAr : item.descEn}
                          </div>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300"
                      }`}>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <Button
                type="button"
                size="lg"
                onClick={() => setActiveInstitutionKind(pendingInstitutionKind)}
                className="w-full h-12 rounded-xl font-black text-sm sm:text-base bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 hover:from-emerald-700 hover:via-teal-700 hover:to-cyan-800 text-white shadow-lg shadow-emerald-700/20 gap-2"
              >
                <span>{language === "ar" ? "متابعة لصفحة تسجيل البيانات" : "Continue to Registration Form"}</span>
                {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </Button>

              <div className="pt-2 border-t border-slate-100 text-center">
                <p className="text-xs sm:text-sm text-slate-600 font-semibold">
                  {language === "ar" ? "لديك حساب بالفعل على منصة UNIGATES؟" : "Already registered on UNIGATES?"}{" "}
                  <Link to="/login" className="text-emerald-700 font-black hover:underline inline-flex items-center gap-1">
                    <span>{t.login}</span>
                  </Link>
                </p>
              </div>
            </div>
          </div>
        ) : !submitted ? (
          <div className="max-w-2xl w-full">
            <div className="text-center mb-8">
              <button onClick={() => setSelectedRole(null)} className="text-sm text-primary hover:text-primary/80 font-semibold mb-4 inline-flex items-center gap-1 transition-colors">
                {language === "ar" ? "تغيير نوع الحساب ←" : "→ Change account type"}
              </button>
              <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-l from-foreground to-primary bg-clip-text text-transparent mb-2">
                {t.signupPage.title} — {pageTitle}
              </h1>
              <p className="text-muted-foreground">{t.signupPage.subtitle}</p>
            </div>

            <div className="space-y-6">
              {/* Personal Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fullName" className="mb-2 block font-bold text-foreground">{t.signupPage.fullName} <span className="text-destructive">{t.signupPage.required}</span></Label>
                  <Input id="fullName" placeholder={t.signupPage.fullNamePlaceholder} value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-12 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm transition-all duration-300" />
                </div>
                <div>
                  <Label htmlFor="phone" className="mb-2 block font-bold text-foreground">{t.signupPage.phone} <span className="text-destructive">{t.signupPage.required}</span></Label>
                  <div className="flex gap-2" dir="ltr">
                    <Select value={countryCode} onValueChange={setCountryCode}>
                      <SelectTrigger className="h-12 w-[130px] shrink-0 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm transition-all duration-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {countryCodes.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {c.country} {c.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input id="phone" type="tel" placeholder={t.signupPage.phonePlaceholder} value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 flex-1 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm transition-all duration-300" dir="ltr" />
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="email" className="mb-2 block font-bold text-foreground">{t.signupPage.email} <span className="text-destructive">{t.signupPage.required}</span></Label>
                <Input id="email" type="email" placeholder={t.signupPage.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm transition-all duration-300" dir="ltr" />
              </div>

              {/* Free account notice for both */}
              <div className="rounded-2xl border-2 border-primary/10 bg-gradient-to-r from-primary/5 to-transparent p-4 text-center">
                <p className="text-sm font-bold text-primary">
                  🎓 {language === "ar" 
                    ? (isLecturer 
                      ? "التسجيل مجاني — حسابك يخضع لمراجعة المنصة قبل التفعيل" 
                      : "حساب الطالب مجاني بالكامل — سجّل الآن واستفد من جميع الدورات!")
                    : (isLecturer 
                      ? "Registration is free — Your account requires platform review before activation" 
                      : "Student account is completely free — Sign up now and access all courses!")}
                </p>
                {isLecturer && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {language === "ar" 
                      ? "يتم خصم 30% من سعر كل دورة لصالح المنصة عند اشتراك الطلاب" 
                      : "30% platform commission is deducted from each course subscription"}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="password" className="mb-2 block font-bold text-foreground">{t.signupPage.password} <span className="text-destructive">{t.signupPage.required}</span></Label>
                  <div className="relative">
                    <Input id="password" type={showPassword ? "text" : "password"} placeholder={t.signupPage.passwordPlaceholder} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pe-10 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm transition-all duration-300" dir="ltr" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">{t.signupPage.passwordRules}</p>
                </div>
                <div>
                  <Label htmlFor="confirmPassword" className="mb-2 block font-bold text-foreground">{t.signupPage.confirmPassword} <span className="text-destructive">{t.signupPage.required}</span></Label>
                  <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder={t.signupPage.confirmPasswordPlaceholder} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-12 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm transition-all duration-300" dir="ltr" />
                  <div className="flex items-center justify-between mt-1.5">
                    {confirmPassword && password !== confirmPassword ? (
                      <p className="text-xs text-destructive">{t.signupPage.passwordMismatch}</p>
                    ) : <span />}
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                      {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showConfirmPassword ? (language === "ar" ? "إخفاء" : "Hide") : (language === "ar" ? "إظهار" : "Show")}
                    </button>
                  </div>
                </div>
              </div>

              <Separator className="bg-primary/10" />

              {/* Universal Identity Document Selection (National ID or Passport) */}
              <div className="space-y-3 p-4 rounded-2xl bg-primary/5 border-2 border-primary/10">
                <div className="flex items-center justify-between">
                  <Label htmlFor="idType" className="font-bold text-foreground text-sm">
                    {language === "ar" ? "نوع وثيقة إثبات الشخصية" : "Identity Document Type"} <span className="text-destructive">{t.signupPage.required}</span>
                  </Label>
                  <span className="text-xs text-primary font-bold">
                    {language === "ar" ? "متاح لجميع الجنسيات دولياً 🌍" : "Universal Support 🌍"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select value={idType} onValueChange={(val: any) => setIdType(val)}>
                    <SelectTrigger id="idType" className="h-12 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm font-bold text-xs sm:text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="national_id" className="text-xs sm:text-sm font-bold">
                        🆔 {language === "ar" ? "بطاقة الرقم القومي / الهوية الوطنية (National ID)" : "National Identity Card"}
                      </SelectItem>
                      <SelectItem value="passport" className="text-xs sm:text-sm font-bold">
                        🛂 {language === "ar" ? "جواز السفر الدولي (International Passport)" : "International Passport"}
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  <Input
                    id="idNumber"
                    type="text"
                    placeholder={idType === "passport" 
                      ? (language === "ar" ? "رقم الجواز (مثال: A12345678)" : "Passport Number (e.g. A12345678)")
                      : (language === "ar" ? "رقم الهوية / القومي (5-15 خانة)" : "ID Number (5-15 chars)")}
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    maxLength={15}
                    className="h-12 rounded-xl border-2 border-primary/10 focus:border-primary/40 bg-white shadow-sm font-mono text-xs sm:text-sm"
                    dir="ltr"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {language === "ar"
                    ? "يقبل النظام أرقام الهويات وجوازات السفر العالمية من 5 إلى 15 حرفاً أو رقماً لجميع المستخدمين."
                    : "The system accepts 5 to 15 alphanumeric characters for all nationalities globally."}
                </p>
              </div>

              {/* File Uploads */}
              <div className="space-y-5">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Upload className="w-4 h-4 text-primary" />
                  </div>
                  {t.signupPage.documentsTitle}
                </h3>

                {/* ID Photo */}
                <div>
                  <Label className="mb-2 block font-semibold text-foreground">{t.signupPage.idPhoto}</Label>
                  <div className="relative">
                    {idPhotoPreview ? (
                      <div className="relative w-full h-40 rounded-2xl overflow-hidden border-2 border-primary/10 shadow-md">
                        <img src={idPhotoPreview} alt={t.signupPage.idPhoto} className="w-full h-full object-cover" />
                        <button type="button" aria-label={language === "ar" ? "حذف صورة الهوية" : "Remove ID photo"} onClick={() => { setIdPhoto(null); setIdPhotoPreview(null); }} className="absolute top-2 left-2 w-8 h-8 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-32 rounded-2xl border-2 border-dashed border-primary/20 bg-gradient-to-br from-primary/5 to-transparent cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                        <Upload className="w-8 h-8 text-primary/40 mb-2" />
                        <span className="text-sm text-muted-foreground font-medium">{t.signupPage.idPhotoUpload}</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e, setIdPhoto, setIdPhotoPreview)} />
                      </label>
                    )}
                  </div>
                </div>

                {/* University Certificate - Lecturer only */}
                {isLecturer && (
                  <div>
                    <Label className="mb-2 block font-semibold text-foreground">{t.signupPage.uniCert}</Label>
                    <div className="relative">
                      {uniCertPreview ? (
                        <div className="relative w-full h-40 rounded-2xl overflow-hidden border-2 border-primary/10 shadow-md">
                          <img src={uniCertPreview} alt={t.signupPage.uniCert} className="w-full h-full object-cover" />
                          <button type="button" aria-label={language === "ar" ? "حذف الشهادة الجامعية" : "Remove university certificate"} onClick={() => { setUniCert(null); setUniCertPreview(null); }} className="absolute top-2 left-2 w-8 h-8 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center h-32 rounded-2xl border-2 border-dashed border-primary/20 bg-gradient-to-br from-primary/5 to-transparent cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                          <Upload className="w-8 h-8 text-primary/40 mb-2" />
                          <span className="text-sm text-muted-foreground font-medium">{t.signupPage.uniCertUpload}</span>
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e, setUniCert, setUniCertPreview)} />
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {/* Additional Certificates - Lecturer only */}
                {isLecturer && (
                  <div>
                    <Label className="mb-2 block font-semibold text-foreground">{t.signupPage.additionalCerts}</Label>
                    {additionalCertPreviews.length > 0 && (
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        {additionalCertPreviews.map((preview, i) => (
                          <div key={i} className="relative h-28 rounded-xl overflow-hidden border-2 border-primary/10 shadow-md">
                            <img src={preview} alt={`${t.signupPage.additionalCerts} ${i + 1}`} className="w-full h-full object-cover" />
                            <button type="button" aria-label={language === "ar" ? `حذف الشهادة الإضافية ${i + 1}` : `Remove additional certificate ${i + 1}`} onClick={() => removeAdditionalCert(i)} className="absolute top-1 left-1 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="flex flex-col items-center justify-center h-24 rounded-2xl border-2 border-dashed border-primary/20 bg-gradient-to-br from-primary/5 to-transparent cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                      <Upload className="w-6 h-6 text-primary/40 mb-1" />
                      <span className="text-sm text-muted-foreground font-medium">{t.signupPage.additionalCertsUpload}</span>
                      <input type="file" accept="image/*" multiple className="hidden" onChange={handleMultiFileSelect} />
                    </label>
                  </div>
                )}

                {/* Live Photo */}
                <div>
                  <Label className="mb-2 block font-semibold text-foreground">{t.signupPage.livePhoto}</Label>
                  <div className="relative">
                    {livePhotoPreview ? (
                      <div className="relative w-40 h-40 rounded-full overflow-hidden border-4 border-primary/30 mx-auto shadow-xl">
                        <img src={livePhotoPreview} alt={t.signupPage.livePhoto} className="w-full h-full object-cover" />
                        <button type="button" aria-label={language === "ar" ? "حذف الصورة الشخصية" : "Remove live photo"} onClick={() => { setLivePhoto(null); setLivePhotoPreview(null); }} className="absolute top-1 left-1 w-8 h-8 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-40 w-40 mx-auto rounded-full border-2 border-dashed border-primary/20 bg-gradient-to-br from-primary/5 to-transparent cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all duration-300">
                        <Camera className="w-10 h-10 text-primary/40 mb-2" />
                        <span className="text-xs text-muted-foreground font-medium text-center px-2">{t.signupPage.livePhotoCapture}</span>
                        <input ref={livePhotoRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => handleFileSelect(e, setLivePhoto, setLivePhotoPreview)} />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <Separator className="bg-primary/10" />

              {/* Submit */}
              <Button
                size="lg"
                className="w-full h-13 sm:h-14 text-base sm:text-lg font-bold gap-2 rounded-2xl bg-gradient-to-r from-primary via-primary to-[hsl(180,60%,35%)] hover:from-primary/90 hover:via-primary/90 hover:to-[hsl(180,60%,30%)] shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 hover:scale-[1.02] transition-all duration-300"
                disabled={!fullName || !email || !password || !confirmPassword || password !== confirmPassword || !phone || loading}
                onClick={handleSubmit}
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowIcon className="w-5 h-5" />}
                {t.signupPage.createAccount}
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-lg w-full text-center">
            <div className="mb-8 flex justify-center">
              <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-primary via-primary to-[hsl(180,60%,35%)] flex items-center justify-center shadow-2xl shadow-primary/30 animate-bounce-subtle">
                <GraduationCap className="w-14 h-14 text-white" />
              </div>
            </div>
            <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-l from-foreground to-primary bg-clip-text text-transparent mb-4">{t.signupPage.checkEmail}</h1>
            <p className="text-muted-foreground mb-10 leading-relaxed max-w-md mx-auto text-sm sm:text-base">
              {t.signupPage.checkEmailDesc}{" "}
              <span className="font-bold text-primary">{email}</span>.
              {" "}{t.signupPage.checkEmailAction}
            </p>
            <Link to="/login">
              <Button size="lg" className="h-14 text-lg font-bold px-10 rounded-2xl bg-gradient-to-r from-primary via-primary to-[hsl(180,60%,35%)] hover:from-primary/90 hover:via-primary/90 hover:to-[hsl(180,60%,30%)] shadow-xl shadow-primary/25 hover:shadow-2xl hover:shadow-primary/30 hover:scale-105 transition-all duration-300">
                {t.signupPage.goToLogin}
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
};

export default Signup;

