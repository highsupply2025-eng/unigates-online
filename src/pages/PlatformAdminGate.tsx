import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LogIn,
  UserPlus,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  Check,
  X,
  Search,
  Building2,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  LogOut,
  Phone,
  MapPin,
  RefreshCw,
  FileText,
  KeyRound,
  Send,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { localizeErrorMessage } from "@/lib/localizeError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import CloudHeader from "@/components/cloud/CloudHeader";

interface RegistrationRow {
  id: string;
  college_name: string;
  university_name: string | null;
  city: string;
  address: string | null;
  dean_name: string;
  logo_url: string | null;
  email: string;
  phone: string;
  student_count: number;
  status: string;
  notes: string | null;
  created_at: string;
}

export default function PlatformAdminGate() {
  const { dir, isRtl } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmailDisplay, setAdminEmailDisplay] = useState("");
  const [authTab, setAuthTab] = useState<"login" | "create">("login");
  const [loginMethod, setLoginMethod] = useState<"password" | "otp">("password");

  // Login / Create form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [otpStep, setOtpStep] = useState<"email" | "code">("email");
  const [otpCode, setOtpCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard state
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const ar = (a: string, e: string) => (isRtl ? a : e);

  const checkAdminSession = async () => {
    setCheckingAuth(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setAuthorized(false);
        return;
      }
      const userEmail = (user.email || "").toLowerCase();
      const [{ data: roles }, { data: prof }] = await Promise.all([
        supabase.from("user_roles").select("role, approved").eq("user_id", user.id).eq("role", "admin"),
        supabase.from("profiles").select("role").or(`user_id.eq.${user.id},id.eq.${user.id}`).maybeSingle(),
      ]);
      const isAdmin =
        (roles && roles.length > 0) ||
        prof?.role === "admin" ||
        user.user_metadata?.role === "admin" ||
        userEmail === "darobaid@unigates.online" ||
        userEmail === "highsupply2025@gmail.com" ||
        userEmail.startsWith("admin@");

      if (isAdmin) {
        localStorage.setItem("unigates_admin_session", "true");
        setAdminEmailDisplay(user.email || "");
        setAuthorized(true);
      } else {
        setAuthorized(false);
      }
    } finally {
      setCheckingAuth(false);
    }
  };

  const loadRegistrations = async () => {
    setLoadingRows(true);
    try {
      const { data, error } = await supabase
        .from("college_registrations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setRows((data as RegistrationRow[]) || []);
    } catch (err: any) {
      toast({
        title: ar("تعذر تحميل الطلبات", "Failed to load registrations"),
        description: err?.message,
        variant: "destructive",
      });
    } finally {
      setLoadingRows(false);
    }
  };

  useEffect(() => {
    checkAdminSession();
  }, []);

  useEffect(() => {
    if (authorized) {
      loadRegistrations();
    }
  }, [authorized]);

  const handlePasswordAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !password) {
      toast({
        title: ar("بيانات مطلوبة", "Required Fields"),
        description: ar("أدخل البريد الإلكتروني وكلمة المرور", "Enter your email and password"),
        variant: "destructive",
      });
      return;
    }

    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password,
      });
      if (error) throw error;
      if (!data.user) throw new Error(ar("تعذر تسجيل الدخول", "Login failed"));

      const userEmail = (data.user.email || "").toLowerCase();
      const [{ data: roles }, { data: prof }] = await Promise.all([
        supabase.from("user_roles").select("role, approved").eq("user_id", data.user.id).eq("role", "admin"),
        supabase.from("profiles").select("role").or(`user_id.eq.${data.user.id},id.eq.${data.user.id}`).maybeSingle(),
      ]);
      const isAdmin =
        (roles && roles.length > 0) ||
        prof?.role === "admin" ||
        data.user.user_metadata?.role === "admin" ||
        userEmail === "darobaid@unigates.online" ||
        userEmail === "highsupply2025@gmail.com" ||
        userEmail.startsWith("admin@");

      if (!isAdmin) {
        await supabase.auth.signOut();
        toast({
          title: ar("صلاحية غير كافية", "Access Denied"),
          description: ar("هذا الحساب لا يملك صلاحية إدارة المنصة", "This account does not have platform admin privileges"),
          variant: "destructive",
        });
        return;
      }

      localStorage.setItem("unigates_admin_session", "true");
      setAdminEmailDisplay(data.user.email || "");
      setAuthorized(true);
      toast({ title: ar("تم تسجيل الدخول إلى لوحة الإدارة", "Signed in to Admin Console") });
    } catch (err: any) {
      toast({
        title: ar("تعذر تسجيل الدخول", "Login Failed"),
        description: localizeErrorMessage(err, isRtl, "تأكد من البريد الإلكتروني وكلمة المرور", "Check email and password"),
        variant: "destructive",
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendAdminCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes("@")) {
      toast({
        title: ar("بريد إلكتروني غير صالح", "Invalid Email"),
        description: ar("يرجى إدخال البريد الإلكتروني الخاص بحساب الإدارة", "Please enter a valid admin email"),
        variant: "destructive",
      });
      return;
    }

    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: targetEmail,
        options: {
          shouldCreateUser: false,
        },
      });
      if (error) throw error;

      setOtpStep("code");
      setOtpCode("");
      toast({
        title: ar("تم إرسال كود الدخول", "Verification Code Sent"),
        description: ar(`راجع بريدك (${targetEmail}) وأدخل كود التحقق لفتح صفحة الأدمن`, `Check ${targetEmail} and enter the code`),
      });
    } catch (err: any) {
      toast({
        title: ar("تعذر إرسال الكود", "Failed to Send Code"),
        description: localizeErrorMessage(err, isRtl, "تأكد من أن البريد مسجل كحساب أدمن", "Make sure this email is registered as an admin"),
        variant: "destructive",
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyAdminCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    const cleanToken = otpCode.trim();
    if (!cleanToken) {
      toast({
        title: ar("الكود مطلوب", "Code Required"),
        description: ar("أدخل كود التحقق المرسل إلى بريدك", "Enter the verification code sent to your email"),
        variant: "destructive",
      });
      return;
    }

    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: targetEmail,
        token: cleanToken,
        type: "email",
      });
      if (error) throw error;
      if (!data.user) throw new Error(ar("تعذر التحقق من الكود", "Verification failed"));

      const userEmail = (data.user.email || "").toLowerCase();
      const [{ data: roles }, { data: prof }] = await Promise.all([
        supabase.from("user_roles").select("role, approved").eq("user_id", data.user.id).eq("role", "admin"),
        supabase.from("profiles").select("role").or(`user_id.eq.${data.user.id},id.eq.${data.user.id}`).maybeSingle(),
      ]);
      const isAdmin =
        (roles && roles.length > 0) ||
        prof?.role === "admin" ||
        data.user.user_metadata?.role === "admin" ||
        userEmail === "darobaid@unigates.online" ||
        userEmail === "highsupply2025@gmail.com" ||
        userEmail.startsWith("admin@");

      if (!isAdmin) {
        await supabase.auth.signOut();
        toast({
          title: ar("صلاحية غير كافية", "Access Denied"),
          description: ar("هذا الحساب لا يملك صلاحية إدارة المنصة", "This account does not have platform admin privileges"),
          variant: "destructive",
        });
        return;
      }

      localStorage.setItem("unigates_admin_session", "true");
      setAdminEmailDisplay(data.user.email || "");
      setAuthorized(true);
      toast({ title: ar("تم التحقق بنجاح — مرحباً بك في لوحة الإدارة", "Verified — Welcome to the Admin Portal") });
    } catch (err: any) {
      toast({
        title: ar("كود التحقق غير صحيح", "Invalid Code"),
        description: localizeErrorMessage(err, isRtl, "تأكد من الكود أو اطلب كوداً جديداً", "Check the code or request a new one"),
        variant: "destructive",
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      toast({
        title: ar("بيانات غير مكتملة", "Incomplete Details"),
        description: ar("أدخل الاسم والبريد الإلكتروني وكلمة مرور لا تقل عن 8 أحرف", "Enter name, email, and an 8+ character password"),
        variant: "destructive",
      });
      return;
    }
    if (password !== confirmPassword) {
      toast({
        title: ar("كلمتا المرور غير متطابقتين", "Passwords do not match"),
        variant: "destructive",
      });
      return;
    }

    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/ug-portal-gate`,
          data: {
            full_name: fullName.trim(),
            role: "admin",
            account_type: "admin",
          },
        },
      });
      if (error) throw error;

      if (data.session && data.user) {
        localStorage.setItem("unigates_admin_session", "true");
        setAdminEmailDisplay(data.user.email || "");
        setAuthorized(true);
        toast({ title: ar("تم إنشاء حساب الأدمن وتفعيله", "Admin account created and signed in") });
      } else {
        toast({
          title: ar("تم إنشاء حساب الأدمن", "Admin Account Created"),
          description: ar("تحقق من بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول من هنا", "Check your email to confirm, then sign in here"),
        });
        setAuthTab("login");
      }
    } catch (err: any) {
      toast({
        title: ar("تعذر إنشاء الحساب", "Creation Failed"),
        description: localizeErrorMessage(err, isRtl),
        variant: "destructive",
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDecision = async (id: string, approve: boolean) => {
    setBusyId(id);
    try {
      const { error } = await supabase.rpc("review_college_registration" as any, {
        _registration_id: id,
        _decision: approve ? "approved" : "rejected",
      });
      if (error) {
        // Fallback direct update if RPC fails for newer schema rows
        const { error: updErr } = await supabase
          .from("college_registrations")
          .update({ status: approve ? "approved" : "rejected" })
          .eq("id", id);
        if (updErr) throw updErr;
      }
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: approve ? "approved" : "rejected" } : r))
      );
      toast({
        title: approve ? ar("تم اعتماد المؤسسة بنجاح", "Institution Approved") : ar("تم رفض الطلب", "Application Rejected"),
      });
    } catch (err: any) {
      toast({
        title: ar("تعذر تنفيذ القرار", "Action Failed"),
        description: err?.message,
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem("unigates_admin_session");
    await supabase.auth.signOut();
    setAuthorized(false);
    navigate("/");
  };

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.college_name?.toLowerCase().includes(q) ||
        r.dean_name?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.city?.toLowerCase().includes(q)
      );
    });
  }, [rows, statusFilter, search]);

  const counts = useMemo(() => ({
    pending: rows.filter((r) => r.status === "pending").length,
    approved: rows.filter((r) => r.status === "approved").length,
    rejected: rows.filter((r) => r.status === "rejected").length,
    students: rows.filter((r) => r.status === "approved").reduce((acc, r) => acc + (r.student_count || 0), 0),
  }), [rows]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50/70 via-background to-teal-50/50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="cloud-site min-h-screen bg-gradient-to-br from-emerald-50/70 via-background to-teal-50/50 text-foreground flex flex-col font-sans" dir={dir}>
        <CloudHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-8 md:py-12">
          <div className="max-w-4xl w-full bg-white border border-emerald-500/20 rounded-3xl shadow-2xl shadow-emerald-950/10 overflow-hidden grid grid-cols-1 lg:grid-cols-5">
            {/* Brand Side Panel */}
            <div className="hidden lg:flex lg:col-span-2 flex-col justify-between p-8 bg-gradient-to-br from-emerald-700 via-teal-700 to-cyan-800 text-white relative overflow-hidden">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <div>
                  <div className="text-2xl font-black tracking-tight">UNIGATES ADMIN</div>
                  <p className="text-xs text-emerald-100/90 font-semibold mt-1">
                    {ar("بوابة إدارة المنصة السحابية المخفية", "Hidden Platform Administration Gate")}
                  </p>
                </div>
                <p className="text-sm text-white/90 leading-relaxed pt-2 font-medium">
                  {ar(
                    "سجّل الدخول بحساب الإدارة أو أنشئ حساب أدمن جديد لمراجعة طلبات الكليات والمعاهد والمدارس والمراكز واعتمادها.",
                    "Sign in with your admin account or create a new admin account to review and approve institution requests."
                  )}
                </p>
              </div>
              <div className="pt-6 border-t border-white/15 text-xs font-bold text-emerald-50 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-300" />
                  <span>{ar("وصول سري عبر 5 ضغطات على الشعار", "Secret 5-tap logo access")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-300" />
                  <span>{ar("اعتماد مباشر لطلبات المؤسسات", "Direct institution approvals")}</span>
                </div>
              </div>
            </div>

            {/* Form Side */}
            <div className="lg:col-span-3 p-6 sm:p-10 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                    {authTab === "login" ? ar("دخول إدارة المنصة", "Platform Admin Sign In") : ar("إنشاء حساب أدمن جديد", "Create New Admin Account")}
                  </h1>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
                    {ar("بوابة خاصة بإدارة UNIGATES", "Private UNIGATES management portal")}
                  </p>
                </div>
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setAuthTab("login")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${authTab === "login" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
                  >
                    {ar("دخول", "Sign In")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab("create")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${authTab === "create" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
                  >
                    {ar("حساب جديد", "New Account")}
                  </button>
                </div>
              </div>

              {authTab === "login" && (
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { setLoginMethod("password"); setOtpStep("email"); }}
                    className={`py-2 rounded-lg transition-all ${loginMethod === "password" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
                  >
                    {ar("الدخول المباشر بكلمة المرور", "Direct Password Login")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMethod("otp")}
                    className={`py-2 rounded-lg transition-all ${loginMethod === "otp" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
                  >
                    {ar("الدخول بكود البريد", "Email Code Login")}
                  </button>
                </div>
              )}

              <form
                onSubmit={
                  authTab === "login"
                    ? (loginMethod === "password"
                        ? handlePasswordAdminLogin
                        : (otpStep === "email" ? handleSendAdminCode : handleVerifyAdminCode))
                    : handleCreateAdmin
                }
                className="space-y-4"
              >
                {authTab === "create" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{ar("الاسم الكامل", "Full Name")}</span>
                    </Label>
                    <Input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={ar("اسم مسؤول المنصة", "Platform admin name")}
                      className="h-11 rounded-xl"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{ar("البريد الإلكتروني للأدمن", "Admin Email Address")}</span>
                  </Label>
                  <Input
                    required
                    type="email"
                    dir="ltr"
                    disabled={authTab === "login" && loginMethod === "otp" && otpStep === "code"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="highsupply2025@gmail.com"
                    className="h-11 rounded-xl"
                  />
                </div>

                {authTab === "login" && loginMethod === "password" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{ar("كلمة المرور", "Password")}</span>
                    </Label>
                    <div className="relative">
                      <Input
                        required
                        type={showPass ? "text" : "password"}
                        dir="ltr"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-11 rounded-xl pe-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {authTab === "login" && loginMethod === "otp" && otpStep === "code" && (
                  <div className="space-y-3 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-500/20">
                    <div className="text-xs font-bold text-emerald-900">
                      {ar(`تم إرسال كود الدخول إلى: ${email}`, `Login code sent to: ${email}`)}
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{ar("كود التحقق", "Verification Code")}</span>
                      </Label>
                      <Input
                        required
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="h-12 rounded-xl text-center text-lg font-mono font-black tracking-[0.3em] bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => handleSendAdminCode()}
                        disabled={authLoading}
                        className="text-emerald-700 hover:underline"
                      >
                        {ar("إعادة إرسال الكود", "Resend code")}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setOtpStep("email"); setOtpCode(""); }}
                        className="text-slate-500 hover:text-slate-800"
                      >
                        {ar("تغيير البريد الإلكتروني", "Change email")}
                      </button>
                    </div>
                  </div>
                )}

                {authTab === "create" && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{ar("كلمة المرور", "Password")}</span>
                      </Label>
                      <div className="relative">
                        <Input
                          required
                          type={showPass ? "text" : "password"}
                          dir="ltr"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-11 rounded-xl pe-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{ar("تأكيد كلمة المرور", "Confirm Password")}</span>
                      </Label>
                      <Input
                        required
                        type={showPass ? "text" : "password"}
                        dir="ltr"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-11 rounded-xl"
                      />
                    </div>
                  </>
                )}

                <Button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-12 rounded-xl font-black text-sm bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 hover:from-emerald-700 hover:via-teal-700 hover:to-cyan-800 text-white shadow-lg shadow-emerald-700/20 gap-2"
                >
                  {authLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : authTab === "login" ? (
                    loginMethod === "otp" && otpStep === "email" ? <Send className="w-4 h-4" /> : <LogIn className="w-4 h-4" />
                  ) : (
                    <UserPlus className="w-4 h-4" />
                  )}
                  <span>
                    {authTab === "login"
                      ? (loginMethod === "password"
                          ? ar("دخول مباشر إلى لوحة الإدارة", "Sign In to Admin Panel")
                          : (otpStep === "email"
                              ? ar("إرسال كود الدخول إلى البريد", "Send Login Code to Email")
                              : ar("تأكيد الكود وفتح صفحة الأدمن", "Verify Code & Open Admin")))
                      : ar("إنشاء حساب الأدمن", "Create Admin Account")}
                  </span>
                </Button>
              </form>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50/50 via-background to-teal-50/40 text-foreground" dir={dir}>
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-emerald-500/15 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-slate-900">
              {ar("لوحة إدارة منصة UNIGATES الجديدة", "UNIGATES Platform Admin Console")}
            </h1>
            <p className="text-[11px] text-slate-500 font-semibold">{adminEmailDisplay}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadRegistrations} disabled={loadingRows} className="gap-1.5 font-bold rounded-xl">
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRows ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{ar("تحديث", "Refresh")}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-1.5 font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl">
            <LogOut className="w-4 h-4" />
            <span>{ar("خروج", "Sign Out")}</span>
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-500/15 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
              <span>{ar("بانتظار المراجعة", "Pending Review")}</span>
              <Clock className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{counts.pending}</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-500/15 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
              <span>{ar("مؤسسات معتمدة", "Approved")}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-700">{counts.approved}</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-500/15 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
              <span>{ar("طلبات مرفوضة", "Rejected")}</span>
              <XCircle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{counts.rejected}</div>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-500/15 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
              <span>{ar("إجمالي الطلاب المعتمدين", "Approved Students")}</span>
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{counts.students.toLocaleString()}</div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-emerald-500/15 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "pending", ar: "قيد المراجعة", en: "Pending" },
                { id: "approved", ar: "المعتمدة", en: "Approved" },
                { id: "rejected", ar: "المرفوضة", en: "Rejected" },
                { id: "all", ar: "الكل", en: "All" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                  statusFilter === tab.id
                    ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {isRtl ? tab.ar : tab.en}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ar("بحث باسم المؤسسة، العميد، أو البريد...", "Search institution, dean, or email...")}
              className="ps-9 h-10 rounded-xl"
            />
          </div>
        </div>

        {/* Registrations List */}
        {loadingRows ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="bg-white rounded-3xl border border-emerald-500/15 p-12 text-center text-slate-500 font-bold">
            {ar("لا توجد طلبات مؤسسات مطابقة حالياً", "No matching institution applications found")}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredRows.map((row) => (
              <div
                key={row.id}
                className="bg-white rounded-2xl border border-emerald-500/15 p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    {row.logo_url ? (
                      <img src={row.logo_url} alt="" className="w-12 h-12 rounded-xl object-contain border border-slate-200 p-1 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-black text-slate-900">{row.college_name}</h3>
                        <Badge
                          className={
                            row.status === "approved"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                              : row.status === "rejected"
                              ? "bg-rose-100 text-rose-800 border-rose-200"
                              : "bg-amber-100 text-amber-800 border-amber-200"
                          }
                        >
                          {row.status === "approved"
                            ? ar("معتمد", "Approved")
                            : row.status === "rejected"
                            ? ar("مرفوض", "Rejected")
                            : ar("قيد المراجعة", "Pending")}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-medium">
                        <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-emerald-600" /> {row.dean_name}</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-600" /> {row.city}{row.address ? ` - ${row.address}` : ""}</span>
                        <span className="flex items-center gap-1" dir="ltr"><Phone className="w-3.5 h-3.5 text-emerald-600" /> {row.phone}</span>
                        <span className="flex items-center gap-1" dir="ltr"><Mail className="w-3.5 h-3.5 text-emerald-600" /> {row.email}</span>
                        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-emerald-600" /> {row.student_count || 0} {ar("طالب", "students")}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {row.notes && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setExpandedId(expandedId === row.id ? null : row.id)}
                        className="rounded-xl text-xs font-bold gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{ar("تفاصيل الملف", "Dossier")}</span>
                      </Button>
                    )}
                    {row.status !== "approved" && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === row.id}
                        onClick={() => handleDecision(row.id, true)}
                        className="rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white gap-1.5"
                      >
                        {busyId === row.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        <span>{ar("موافقة واعتماد", "Approve")}</span>
                      </Button>
                    )}
                    {row.status !== "rejected" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === row.id}
                        onClick={() => handleDecision(row.id, false)}
                        className="rounded-xl text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 gap-1.5"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{ar("رفض", "Reject")}</span>
                      </Button>
                    )}
                  </div>
                </div>

                {expandedId === row.id && row.notes && (
                  <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-sans">
                    {row.notes}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
