import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogIn, KeyRound, Building2, Loader2, ShieldCheck,
  GraduationCap, ArrowLeft, ArrowRight, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import LanguageSelectorDropdown from "@/components/LanguageSelectorDropdown";
import { ThemeToggle } from "@/components/ThemeToggle";
import ugLogo from "@/assets/ug-logo.png";

export const NativeAppHome = () => {
  const { dir } = useLanguage();
  const isRtl = dir === "rtl";
  const navigate = useNavigate();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          if (mounted) setCheckingSession(false);
          return;
        }

        const uid = session.user.id;
        const [{ data: roleRow }, { data: profileRow }] = await Promise.all([
          supabase.from("user_roles").select("role, approved").eq("user_id", uid).limit(1).maybeSingle(),
          supabase.from("profiles").select("role").eq("user_id", uid).maybeSingle(),
        ]);

        const role = (roleRow?.role || profileRow?.role || "").toLowerCase();
        if (!mounted) return;

        if (role === "admin") navigate("/admin", { replace: true });
        else if (role === "student") navigate("/student/dashboard", { replace: true });
        else if (role === "lecturer" || role === "teacher") navigate("/lecturer/dashboard", { replace: true });
        else if (role === "dean" || role === "vice_dean" || role === "department_head") navigate("/leadership/dashboard", { replace: true });
        else if (role === "institution" || role === "college" || role === "institute") navigate("/institution/dashboard", { replace: true });
        else if (role === "school_admin") navigate("/school/dashboard", { replace: true });
        else navigate("/login", { replace: true });
      } catch {
        if (mounted) setCheckingSession(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  if (checkingSession) {
    return (
      <div
        dir={dir}
        className="min-h-screen bg-gradient-to-b from-teal-950 via-background to-background flex flex-col items-center justify-center gap-4 p-6"
      >
        <div className="w-20 h-20 rounded-3xl overflow-hidden shadow-2xl shadow-teal-500/30 p-0.5 bg-gradient-to-br from-teal-400 via-emerald-500 to-indigo-600 animate-pulse">
          <img src={ugLogo} alt="UNIGATES" className="w-full h-full object-cover rounded-[22px]" />
        </div>
        <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
        <p className="text-xs font-bold text-muted-foreground">
          {isRtl ? "جاري تشغيل التطبيق..." : "Launching UNIGATES..."}
        </p>
      </div>
    );
  }

  return (
    <div
      dir={dir}
      className="min-h-screen bg-gradient-to-b from-teal-950/20 via-background to-background text-foreground flex flex-col justify-between p-4 pb-8 select-none"
    >
      {/* Compact Native App Top Bar */}
      <header className="flex items-center justify-between gap-2 pt-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl overflow-hidden shadow-md p-0.5 bg-gradient-to-br from-teal-400 to-emerald-600">
            <img src={ugLogo} alt="UNIGATES" className="w-full h-full object-cover rounded-[10px]" />
          </div>
          <span className="font-black text-base tracking-tight text-foreground">UNIGATES</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ThemeToggle className="h-9 w-9 p-0 rounded-xl" />
          <LanguageSelectorDropdown className="h-9 px-2.5 text-xs rounded-xl" />
        </div>
      </header>

      {/* Center App Welcome & Actions */}
      <main className="flex-1 flex flex-col justify-center max-w-md w-full mx-auto space-y-6 py-6">
        <div className="text-center space-y-3">
          <div className="w-24 h-24 mx-auto rounded-[28px] overflow-hidden shadow-2xl shadow-teal-500/30 p-1 bg-gradient-to-br from-teal-400 via-emerald-500 to-indigo-600">
            <img src={ugLogo} alt="UNIGATES" className="w-full h-full object-cover rounded-[24px]" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold border border-emerald-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isRtl ? "التطبيق التعليمي المتكامل" : "Smart Cloud Campus App"}</span>
          </div>
          <h1 className="text-2xl font-black text-foreground leading-tight">
            {isRtl ? "مرحباً بك في UNIGATES" : "Welcome to UNIGATES"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed px-2">
            {isRtl
              ? "حسابك، محاضراتك، البث المباشر، التكليفات والاختبارات في مكان واحد."
              : "Your classes, live streams, assignments, and exams in one native app."}
          </p>
        </div>

        {/* Primary Native Action Buttons */}
        <div className="space-y-3">
          <Button
            size="lg"
            onClick={() => navigate("/login")}
            className="w-full h-14 rounded-2xl font-black text-sm bg-gradient-to-r from-emerald-500 via-teal-600 to-indigo-600 hover:from-emerald-600 hover:to-indigo-700 text-white shadow-xl shadow-teal-500/25 flex items-center justify-between px-5 active:scale-[0.98] transition-transform"
          >
            <span className="flex items-center gap-3">
              <LogIn className="w-5 h-5" />
              <span>{isRtl ? "تسجيل الدخول إلى حسابي" : "Sign In to My Account"}</span>
            </span>
            {isRtl ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
          </Button>

          <Card
            onClick={() => navigate("/invite")}
            className="border-2 border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 rounded-2xl cursor-pointer active:scale-[0.98] transition-all"
          >
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-foreground">
                    {isRtl ? "التسجيل بكود الدعوة المؤقت" : "Register with Invite Code"}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {isRtl ? "للطلاب وأعضاء هيئة التدريس المدعوين" : "For invited students & faculty"}
                  </p>
                </div>
              </div>
              {isRtl ? <ArrowLeft className="w-4 h-4 text-emerald-600 shrink-0" /> : <ArrowRight className="w-4 h-4 text-emerald-600 shrink-0" />}
            </CardContent>
          </Card>

          <Card
            onClick={() => navigate("/signup")}
            className="border-2 border-border/80 bg-card/80 hover:border-primary/40 rounded-2xl cursor-pointer active:scale-[0.98] transition-all"
          >
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-foreground">
                    {isRtl ? "تسجيل مؤسسة تعليمية جديدة" : "Register New Institution"}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {isRtl ? "كلية، معهد، مدرسة، سنتر، مركز تدريب أو لغات" : "College, Institute, School, or Center"}
                  </p>
                </div>
              </div>
              {isRtl ? <ArrowLeft className="w-4 h-4 text-muted-foreground shrink-0" /> : <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Native App Version Badge */}
      <footer className="text-center text-[11px] font-bold text-muted-foreground/70 flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
        <span>UNIGATES Mobile App • Android & iOS</span>
      </footer>
    </div>
  );
};

export default NativeAppHome;
