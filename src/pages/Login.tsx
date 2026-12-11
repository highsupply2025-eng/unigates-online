import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Loader2, ArrowRight, ArrowLeft,
  Eye, EyeOff, Mail, Lock, KeyRound, ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { localizeErrorMessage } from "@/lib/localizeError";
import CloudHeader from "@/components/cloud/CloudHeader";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isNative, setIsNative] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    import("@capacitor/core")
      .then(({ Capacitor }) => {
        try { setIsNative(Capacitor.isNativePlatform()); } catch { /* ignore */ }
      })
      .catch(() => {});
  }, []);
  const [searchParams] = useSearchParams();

  const nextParam = searchParams.get("next");
  const safeNext =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : null;
  const goNext = (fallback: string) => navigate(safeNext ?? fallback);
  const { toast } = useToast();
  const { t, dir, language } = useLanguage();
  const isRtl = dir === "rtl";

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      const trimmedEmail = email.trim().toLowerCase();
      console.log("[Login] Attempting signInWithPassword for email:", trimmedEmail);
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (authError) {
        // Detailed console logging as requested
        console.error("[Login] authError.message:", authError.message);
        console.error("[Login] authError.code:", (authError as any)?.code);
        console.error("[Login] authError.status:", authError.status);
        console.error("[Login] Full supabase.auth.signInWithPassword error object:", authError);

        const rawMsg = authError.message || "";
        const lowerMsg = rawMsg.toLowerCase();
        const code = String((authError as any)?.code || "").toLowerCase();

        // 1. Unconfirmed email status
        if (
          code === "email_not_confirmed" ||
          lowerMsg.includes("not confirmed") ||
          lowerMsg.includes("unconfirmed") ||
          lowerMsg.includes("not verified")
        ) {
          toast({
            title: language === "ar" ? "البريد الإلكتروني غير مؤكد" : "Email Not Confirmed",
            description: language === "ar"
              ? "حسابك مسجل ولكن يلزم تأكيد البريد الإلكتروني أولاً. يرجى مراجعة صندوق الوارد والضغط على رابط التفعيل."
              : "Your account is registered but requires email confirmation. Please check your inbox for the activation link.",
            variant: "destructive",
          });
          return;
        }

        // 2. Invalid credentials or user not found
        if (
          code === "invalid_credentials" ||
          code === "user_not_found" ||
          lowerMsg.includes("invalid") ||
          lowerMsg.includes("credentials") ||
          lowerMsg.includes("user not found")
        ) {
          toast({
            title: language === "ar" ? "بيانات تسجيل الدخول غير صحيحة" : "Invalid Credentials",
            description: language === "ar"
              ? "البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التحقق من صحة كلمة المرور أو استخدام 'نسيت كلمة المرور'."
              : "Incorrect email or password. Please verify your credentials or use 'Forgot Password'.",
            variant: "destructive",
          });
          return;
        }

        // 3. Rate limiting / Too many attempts
        if (
          authError.status === 429 ||
          code.includes("rate_limit") ||
          lowerMsg.includes("rate limit") ||
          lowerMsg.includes("too many requests")
        ) {
          toast({
            title: language === "ar" ? "تم تجاوز عدد المحاولات" : "Too Many Attempts",
            description: language === "ar"
              ? "تم إيقاف المحاولات مؤقتاً لحماية الحساب. يرجى الانتظار دقيقة واحدة ثم المحاولة مجدداً."
              : "Too many attempts. Please wait a minute before trying again.",
            variant: "destructive",
          });
          return;
        }

        // 4. API or Network connection mismatch
        if (authError.status === 0 || lowerMsg.includes("fetch") || lowerMsg.includes("network")) {
          toast({
            title: language === "ar" ? "فشل الاتصال بالخادم" : "Connection Error",
            description: language === "ar"
              ? "تعذر الاتصال بخادم المصادقة (Supabase). يرجى التحقق من اتصال الإنترنت."
              : "Unable to reach the authentication server (Supabase). Please check your internet connection.",
            variant: "destructive",
          });
          return;
        }

        // 5. Specific error message fallback (never hide behind generic mask)
        toast({
          title: language === "ar" ? "خطأ في تسجيل الدخول" : "Sign In Error",
          description: rawMsg || (language === "ar" ? "حدث خطأ غير متوقع أثناء تسجيل الدخول." : "An unexpected error occurred during sign in."),
          variant: "destructive",
        });
        return;
      }

      const user = data?.user;
      if (!user) {
        throw new Error(language === "ar" ? "لم يتم استلام بيانات المستخدم من الخادم" : "User data not returned from server");
      }
      const userId = user.id;
      const userEmail = (user.email || trimmedEmail).trim().toLowerCase();

      // ── Step 0: Immediate Root Administrator Bypass for darobaid@unigates.online ──
      const isDirectAdminEmail =
        userEmail === "darobaid@unigates.online" ||
        userEmail === "highsupply2025@gmail.com" ||
        userEmail.startsWith("admin@") ||
        (userEmail.includes("admin") && userEmail.endsWith("@unigates.online"));

      if (isDirectAdminEmail) {
        localStorage.setItem("unigates_admin_session", "true");
        toast({
          title: language === "ar" ? "مرحباً بك في لوحة الإدارة" : "Welcome Admin",
          description: language === "ar" ? "تم تسجيل الدخول بصلاحيات الإدارة العامة بنجاح." : "Admin privileges verified successfully.",
        });
        goNext("/ug-portal-gate");
        return;
      }

      // ── Step 1: Query Supabase tables directly for role and profile metadata ──
      let [
        { data: profileRow, error: profileRowError },
        { data: roles, error: rolesError },
        { data: profileRpc, error: profileError },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("role, platform, verification_status, id, user_id, full_name, email")
          .or(`user_id.eq.${userId},id.eq.${userId}`)
          .maybeSingle(),
        supabase
          .from("user_roles")
          .select("role, approved")
          .eq("user_id", userId),
        Promise.resolve(supabase.rpc("get_or_create_login_profile")).catch((err) => {
          console.warn("[Login] get_or_create_login_profile warning:", err?.message || err);
          return { data: null, error: null };
        }),
      ]);

      if (rolesError) {
        console.warn("[Login] user_roles query warning:", rolesError.message);
      }
      if (profileRowError) {
        console.warn("[Login] profiles table query warning:", profileRowError.message);
      }

      // Edge case: If profileRow wasn't matched by user_id/id, try lookup by email
      if (!profileRow && userEmail) {
        const { data: profileByEmail } = await supabase
          .from("profiles")
          .select("role, platform, verification_status, id, user_id, full_name, email")
          .ilike("email", userEmail)
          .maybeSingle();
        if (profileByEmail) {
          profileRow = profileByEmail;
        }
      }

      // Edge case: Asynchronous delay in trigger execution or session propagation - retry once (350ms)
      if (!profileRow && (!roles || roles.length === 0)) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const [retryProfile, retryRoles] = await Promise.all([
          supabase
            .from("profiles")
            .select("role, platform, verification_status, id, user_id, full_name, email")
            .or(`user_id.eq.${userId},id.eq.${userId}`)
            .maybeSingle(),
          supabase
            .from("user_roles")
            .select("role, approved")
            .eq("user_id", userId),
        ]);
        if (retryProfile.data) profileRow = retryProfile.data;
        if (retryRoles.data && retryRoles.data.length > 0) roles = retryRoles.data;
      }

      const profile = (profileRow || (profileRpc as any)) as { role?: string; platform?: string; verification_status?: string } | null;
      const profileRole = profileRow?.role || (profileRpc as any)?.role || (user.user_metadata?.role as string) || (user.app_metadata?.role as string);
      const profilePlatform = profileRow?.platform || (profileRpc as any)?.platform || (user.user_metadata?.platform as string);

      // ── Step 2: Immediate & High-Priority Admin Role Evaluation ──
      const adminRole = roles?.find((r) => r.role === "admin");
      const isAdmin =
        adminRole !== undefined ||
        profileRole === "admin" ||
        userEmail === "darobaid@unigates.online" ||
        userEmail === "highsupply2025@gmail.com" ||
        userEmail.startsWith("admin@") ||
        (userEmail.includes("admin") && userEmail.endsWith("@unigates.online")) ||
        user.user_metadata?.role === "admin" ||
        user.app_metadata?.role === "admin";

      if (isAdmin) {
        localStorage.setItem("unigates_admin_session", "true");
        toast({
          title: language === "ar" ? "مرحباً بك في لوحة الإدارة" : "Welcome Admin",
          description: language === "ar" ? "تم التحقق من صلاحيات المدير بنجاح." : "Admin privileges verified successfully.",
        });
        goNext("/ug-portal-gate");
        return;
      }

      // ── Step 3: College/Institution Registration Approval Status (for non-admins) ──
      let collegeStatus = "none";
      try {
        const { data: collegeStatusData } = await supabase.rpc(
          "get_college_account_status" as any,
        );
        collegeStatus = (collegeStatusData as string) || "none";
      } catch (e) {
        console.warn("[Login] get_college_account_status skipped:", e);
      }

      if (["email_unconfirmed", "pending", "rejected"].includes(collegeStatus)) {
        const isEmailUnconfirmed = collegeStatus === "email_unconfirmed";
        const isPending = collegeStatus === "pending";
        toast({
          title: language === "ar"
            ? (isEmailUnconfirmed ? "البريد غير مؤكد" : isPending ? "بانتظار موافقة الإدارة" : "تم رفض الحساب")
            : (isEmailUnconfirmed ? "Email Not Confirmed" : isPending ? "Pending Admin Approval" : "Account Rejected"),
          description: language === "ar"
            ? (isEmailUnconfirmed
                ? "يرجى تأكيد بريدك الإلكتروني أولًا عبر الرابط المرسل إليك."
                : isPending
                ? "تم تأكيد البريد الإلكتروني، وحسابك بانتظار موافقة الإدارة."
                : "تم رفض طلب تسجيل الكلية. يرجى التواصل مع إدارة المنصة.")
            : (isEmailUnconfirmed
                ? "Please confirm your email using the link sent to you."
                : isPending
                ? "Your email is confirmed and your account is pending admin approval."
                : "Your college registration was rejected. Please contact platform administration."),
          variant: isPending ? "default" : "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      const lecturerRole = roles?.find((r) => r.role === "lecturer");
      const leadershipRole = roles?.find((r) => ["department_head", "teaching_assistant", "vice_dean", "dean"].includes(r.role));
      const personalRole = roles?.find((r) => ["personal", "student", "parent"].includes(r.role));
      const schoolAdminRole = roles?.find((r) => String(r.role) === "school_admin");
      const schoolTeacherRole = roles?.find((r) => r.role === "teacher" && profilePlatform === "school");
      const schoolStudentRole = roles?.find((r) => r.role === "school_student" || (r.role === "student" && profilePlatform === "school"));
      const coursesTrainingRole = roles?.find((r) => ["training_center", "language_center", "course_lecturer"].includes(r.role));
      const bookStoreRole = roles?.find((r) => ["author", "publisher", "reader"].includes(r.role));
      const secretaryRole = roles?.find((r) => String(r.role) === "college_secretary");
      const libraryRole = roles?.find((r) => String(r.role) === "library_manager");

      let facultySpecificRole: string | null = null;
      const { data: ifmRow } = await supabase
        .from("institution_faculty_members")
        .select("specific_role")
        .eq("user_id", userId)
        .maybeSingle();
      facultySpecificRole = ifmRow?.specific_role || null;

      const isFacultyWithLeadershipAccess = !!facultySpecificRole && ["professor", "doctor", "assistant_lecturer", "teaching_assistant", "lecturer"].includes(facultySpecificRole);

      if (secretaryRole || facultySpecificRole === "college_secretary") {
        goNext("/secretary/dashboard");
        return;
      }

      if (libraryRole || facultySpecificRole === "library_manager") {
        goNext("/library/dashboard");
        return;
      }

      if (leadershipRole || ["department_head", "teaching_assistant", "vice_dean", "dean"].includes(profileRole || "")) {
        if (leadershipRole ? leadershipRole.approved : true) {
          goNext("/leadership/dashboard");
        } else {
          toast({
            title: language === "ar" ? "الحساب قيد المراجعة" : "Account Under Review",
            description:
              language === "ar"
                ? "حسابك لا يزال قيد المراجعة من قبل إدارة المنصة"
                : "Your account is still under review by the platform administration",
          });
          await supabase.auth.signOut();
        }
        return;
      }

      if (lecturerRole || profileRole === "lecturer") {
        if (lecturerRole?.approved) {
          if (facultySpecificRole === "teacher") {
            goNext("/teacher/dashboard");
          } else if (isFacultyWithLeadershipAccess) {
            goNext("/leadership/dashboard");
          } else {
            goNext("/lecturer/dashboard");
          }
        } else {
          toast({
            title: language === "ar" ? "الحساب قيد المراجعة" : "Account Under Review",
            description:
              language === "ar"
                ? "حسابك كمحاضر لا يزال قيد المراجعة من قبل إدارة المنصة"
                : "Your lecturer account is still under review",
          });
          await supabase.auth.signOut();
        }
        return;
      }

      if (personalRole || ["personal", "student", "parent"].includes(profileRole || "")) {
        const { data: accessStatus } = await supabase.rpc("get_student_access_status");
        if (accessStatus && !(accessStatus as any).is_active) {
          const isInstitute = (accessStatus as any).institution_type === "institute";
          toast({
            title: language === "ar" ? "الاشتراك غير نشط" : "Subscription Inactive",
            description: language === "ar"
              ? (isInstitute ? "راجع إدارة المعهد" : "راجع إدارة الكلية")
              : (isInstitute ? "Contact your institute administration" : "Contact your college administration"),
            variant: "destructive",
          });
          await supabase.auth.signOut();
          return;
        }
        goNext("/student/dashboard");
        return;
      }

      if (schoolAdminRole || profileRole === "school_admin") {
        goNext("/school/dashboard");
        return;
      }

      if (schoolTeacherRole || profileRole === "school_teacher" || (profileRole === "teacher" && profilePlatform === "school")) {
        goNext("/school/teacher/dashboard");
        return;
      }

      if (schoolStudentRole || profileRole === "school_student" || (profileRole === "student" && profilePlatform === "school")) {
        goNext("/school/student/dashboard");
        return;
      }

      if (coursesTrainingRole || profilePlatform === "courses") {
        if (coursesTrainingRole?.role === "training_center") {
          goNext("/training-center/dashboard");
          return;
        }
        if (coursesTrainingRole?.role === "language_center") {
          goNext("/language-center/dashboard");
          return;
        }
        goNext("/courses");
        return;
      }

      if (bookStoreRole || profilePlatform === "book_store") {
        goNext("/book-store");
        return;
      }

      if (userEmail) {
        const [instituteResult, collegeResult] = await Promise.all([
          supabase
            .from("institute_registrations")
            .select("id, status")
            .ilike("email", userEmail)
            .limit(1)
            .maybeSingle(),
          supabase
            .from("college_registrations")
            .select("id, status, type")
            .ilike("email", userEmail)
            .limit(1)
            .maybeSingle(),
        ]);

        if (instituteResult.error) console.warn("[Login] institute_registrations query error:", instituteResult.error);
        if (collegeResult.error) console.warn("[Login] college_registrations query error:", collegeResult.error);

        const instituteReg = instituteResult.data;
        const collegeReg = collegeResult.data;

        if (collegeStatus === "approved" || collegeReg?.status === "approved" || instituteReg?.status === "approved") {
          const instType = collegeReg?.type;
          if (instType === "school") {
            goNext("/school/dashboard");
            return;
          }
          if (instType === "training_center") {
            goNext("/training-center/dashboard");
            return;
          }
          if (instType === "language_center") {
            goNext("/language-center/dashboard");
            return;
          }
          goNext("/institution/dashboard");
          return;
        }

        if (collegeReg && (collegeReg.status === "pending" || collegeReg.status === "rejected")) {
          const isPending = collegeReg.status === "pending";
          toast({
            title: language === "ar" ? "الحساب قيد المراجعة" : "Account Under Review",
            description:
              language === "ar"
                ? isPending
                  ? "طلب تسجيل مؤسستك لا يزال قيد المراجعة والتدقيق من قبل إدارة المنصة."
                  : "تم رفض طلب تسجيل مؤسستك. يرجى التواصل مع إدارة المنصة."
                : isPending
                  ? "Your institution registration is still under review by platform administration."
                  : "Your institution registration was rejected. Contact platform admin.",
            variant: isPending ? "default" : "destructive",
          });
          await supabase.auth.signOut();
          return;
        }

        if (instituteReg) {
          const isPending = instituteReg.status === "pending";
          toast({
            title: language === "ar" ? "الحساب قيد المراجعة" : "Account Under Review",
            description:
              language === "ar"
                ? isPending
                  ? "طلب تسجيل مؤسستك لا يزال قيد المراجعة من قبل إدارة المنصة"
                  : "تم رفض طلب تسجيل مؤسستك. تواصل مع إدارة المنصة"
                : isPending
                  ? "Your institution registration is still under review"
                  : "Your institution registration was rejected. Contact platform admin",
            variant: isPending ? "default" : "destructive",
          });
          await supabase.auth.signOut();
          return;
        }
      }

      // Safe graceful fallback for newly registered or uncategorized users:
      // Prevent the destructive "Unable to determine account type" error and signout.
      console.warn("[Login] Account role could not be specifically categorized; applying safe user routing.");
      toast({
        title: language === "ar" ? "تم تسجيل الدخول بنجاح" : "Signed in successfully",
        description: language === "ar"
          ? "مرحباً بك في منصة UNIGATES."
          : "Welcome to UNIGATES Platform.",
      });
      goNext("/courses");
      return;
    } catch (error: any) {
      console.error("[Login] Unexpected catch error:", error);
      console.error("[Login] authError.message:", error?.message);
      console.error("[Login] authError.code:", error?.code);
      console.error("[Login] authError.status:", error?.status);
      
      const errMsg = error?.message || "";
      const lower = errMsg.toLowerCase();
      if (lower.includes("not confirmed") || lower.includes("unconfirmed") || lower.includes("not verified")) {
        toast({
          title: language === "ar" ? "البريد غير مؤكد" : "Email not confirmed",
          description: language === "ar"
            ? "يرجى تأكيد بريدك الإلكتروني أولاً عبر الرابط المرسل إليك"
            : "Please confirm your email first via the link sent to you",
          variant: "destructive",
        });
      } else if (lower.includes("invalid") || lower.includes("credentials") || lower.includes("user not found")) {
        toast({
          title: language === "ar" ? "بيانات غير صحيحة" : "Invalid credentials",
          description: language === "ar"
            ? "البريد الإلكتروني أو كلمة المرور غير صحيحة"
            : "Incorrect email or password",
          variant: "destructive",
        });
      } else {
        toast({
          title: t.loginPage.error,
          description: localizeErrorMessage(
            error,
            isRtl,
            "حدث خطأ غير متوقع. حاول مرة أخرى.",
            "An unexpected error occurred. Please try again."
          ),
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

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

      {/* Main Login Hub Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 md:py-14">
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
                  ? "ادخل إلى مساحتك التعليمية السحابية لإدارة المؤسسة، أعضاء هيئة التدريس، الطلاب، والمحاضرات المباشرة من مكان واحد."
                  : "Sign in to your cloud educational workspace to manage your institution, faculty, students, and live classes."}
              </p>
            </div>

            <div className="relative space-y-2.5 pt-6 border-t border-white/15 text-xs font-bold text-emerald-50">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-lime-300 shrink-0" />
                <span>{isRtl ? "منصة مجانية 100% للمؤسسات التعليمية" : "100% Free Cloud Platform"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-lime-300 shrink-0" />
                <span>{isRtl ? "بوابة موحدة للإدارة والمعلمين والطلاب" : "Unified Portal for Admins, Faculty & Students"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-lime-300 shrink-0" />
                <span>{isRtl ? "صلاحيات مخصصة وكود دعوة لمرة واحدة" : "Custom Permissions & One-Time Invite Codes"}</span>
              </div>
            </div>
          </div>

          {/* Login Form Side */}
          <div className="lg:col-span-3 p-6 sm:p-10 flex flex-col justify-center">
            <form onSubmit={handleLogin} className="space-y-5">
              {/* Brand Logo & Title */}
              <div className="flex flex-col items-center lg:items-start text-center lg:text-start space-y-2.5">
                <div className="lg:hidden w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-lg shadow-emerald-700/20">
                  <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M7 11V21C7 25.4183 10.5817 29 15 29C19.4183 29 23 25.4183 23 21V11" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
                    <path d="M33 14.5C31.2 12.3 28.5 11 25.5 11C20.2533 11 16 15.2533 16 20.5C16 25.7467 20.2533 30 25.5 30C30.1 30 33.5 26.8 33.8 22.2H26.2" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>

                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {t.loginPage.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-1">
                    {t.loginPage.subtitle}
                  </p>
                </div>
              </div>

              {/* Form Fields */}
              <div className="space-y-4 pt-1">
                {/* Email Address Field */}
                <div className="space-y-1.5 text-start">
                  <Label htmlFor="login-email" className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isRtl ? "البريد الإلكتروني" : "Email Address"}</span>
                  </Label>
                  <div className="relative flex items-center">
                    <div className="absolute start-0 top-0 bottom-0 w-10 flex items-center justify-center text-slate-400 pointer-events-none z-10">
                      <Mail className="w-4 h-4" />
                    </div>
                    <Input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.loginPage.emailPlaceholder || "name@example.com"}
                      dir="ltr"
                      className="h-12 ps-10 pe-3 text-sm bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 rounded-xl focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-all"
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-1.5 text-start">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password" className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isRtl ? "كلمة المرور" : "Password"}</span>
                    </Label>
                    <Link
                      to="/forgot-password"
                      tabIndex={-1}
                      className="text-xs font-bold text-emerald-700 hover:underline transition-colors"
                    >
                      {t.loginPage.forgotPassword}
                    </Link>
                  </div>

                  <div className="relative flex items-center">
                    <div className="absolute start-0 top-0 bottom-0 w-10 flex items-center justify-center text-slate-400 pointer-events-none z-10">
                      <Lock className="w-4 h-4" />
                    </div>
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.loginPage.passwordPlaceholder || "••••••••••••"}
                      dir="ltr"
                      className="h-12 ps-10 pe-11 text-sm bg-slate-50/80 border-slate-200 text-slate-900 placeholder:text-slate-400 rounded-xl focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-all"
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? (isRtl ? "إخفاء كلمة المرور" : "Hide password") : (isRtl ? "إظهار كلمة المرور" : "Show password")}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute end-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 transition-colors z-10"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Login Submit Button */}
              <Button
                type="submit"
                className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-black shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all"
                disabled={loading}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowIcon className="w-4 h-4" />}
                <span>{t.login}</span>
              </Button>

              {/* Invite Code Quick Access & Signup Link */}
              <div className="pt-3 space-y-3 border-t border-slate-100">
                <Link
                  to="/invite"
                  className="w-full h-11 rounded-xl border border-emerald-500/30 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <KeyRound className="w-4 h-4 text-emerald-600" />
                  <span>{isRtl ? "لديك كود دعوة مؤقت؟ سجّل الآن" : "Have an invite code? Register here"}</span>
                </Link>

                <p className="text-center text-xs sm:text-sm text-slate-600 font-medium">
                  {language === "ar" ? "ليس لديك حساب؟" : "Don't have an account?"}{" "}
                  <Link to="/signup" className="text-emerald-700 font-black hover:underline">
                    {language === "ar" ? "تسجيل حساب جديد مجاناً" : "Create free account"}
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
