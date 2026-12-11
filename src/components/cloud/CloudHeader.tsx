import { useEffect, useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, ArrowUpLeft, Globe, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

export default function CloudHeader() {
  const { isRtl, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const handleLogoTap = (e: MouseEvent<HTMLAnchorElement>) => {
    const win = window as unknown as { __ugTapCount?: number; __ugTapTimer?: number };
    const next = (win.__ugTapCount || 0) + 1;
    win.__ugTapCount = next;
    if (win.__ugTapTimer) window.clearTimeout(win.__ugTapTimer);
    win.__ugTapTimer = window.setTimeout(() => {
      win.__ugTapCount = 0;
    }, 2500);

    if (next >= 2 && next < 5) {
      e.preventDefault();
    }
    if (next >= 5) {
      e.preventDefault();
      win.__ugTapCount = 0;
      if (win.__ugTapTimer) window.clearTimeout(win.__ugTapTimer);
      navigate("/ug-portal-gate");
    }
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setSignedIn(Boolean(data.session)); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  return <header className="cloud-header">
    <Link to="/" onClick={handleLogoTap} className="cloud-brand group" aria-label="UNIGATES">
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-md shadow-emerald-700/20 ring-1 ring-emerald-500/20 group-hover:scale-105 transition-transform shrink-0">
        <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M7 11V21C7 25.4183 10.5817 29 15 29C19.4183 29 23 25.4183 23 21V11" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M33 14.5C31.2 12.3 28.5 11 25.5 11C20.2533 11 16 15.2533 16 20.5C16 25.7467 20.2533 30 25.5 30C30.1 30 33.5 26.8 33.8 22.2H26.2" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="flex flex-col justify-center">
        <strong dir="ltr" className="inline-flex items-start text-xl sm:text-[23px] font-black tracking-tight text-foreground leading-none">
          <span>UNIGATES</span>
          <sup className="text-[10px] font-extrabold text-primary ms-0.5 mt-0.5">®</sup>
        </strong>
        <small className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground mt-1 leading-none">
          {isRtl ? "مساحة للتعليم. أفق بلا حدود." : "Space to teach. Room to grow."}
        </small>
      </div>
    </Link>
    <div className="flex items-center gap-2 sm:gap-4">
      <Button variant="ghost" size="sm" onClick={() => setLanguage(isRtl ? "en" : "ar")} aria-label={isRtl ? "Switch to English" : "التحويل للعربية"}><Globe /> <span className="hidden sm:inline">{isRtl ? "EN" : "العربية"}</span></Button>
      <Button asChild variant="ghost" className="hidden md:inline-flex font-bold text-[#0d9488] hover:text-[#059669] hover:bg-emerald-50/80 gap-2">
        <Link to={signedIn ? "/profile" : "/login"}>
          <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-sm">
            <UserRound className="w-3.5 h-3.5" />
          </span>
          <span>{isRtl ? (signedIn ? "حسابي" : "تسجيل الدخول") : (signedIn ? "My profile" : "Sign in")}</span>
        </Link>
      </Button>
      <Link
        to="/signup"
        onClick={() => setOpen(false)}
        className="cloud-primary inline-flex items-center justify-center text-xs sm:text-sm px-3 sm:px-4 h-9 sm:h-10 rounded-md font-bold cursor-pointer relative z-50 shrink-0 transition-colors"
      >
        <span>{isRtl ? "احجز مساحتك" : "Get your space"}</span>
        <ArrowUpLeft className="w-4 h-4 shrink-0" />
      </Link>
      <Button variant="ghost" size="icon" className="md:hidden" aria-expanded={open} aria-label={isRtl ? "القائمة" : "Menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
    </div>
    {open && <nav className="cloud-mobile-menu" aria-label={isRtl ? "قائمة الجوال" : "Mobile menu"}><Link to={signedIn ? "/profile" : "/login"} onClick={() => setOpen(false)}>{isRtl ? (signedIn ? "حسابي" : "تسجيل الدخول") : (signedIn ? "My profile" : "Sign in")}</Link><Link to="/signup" className="font-bold text-primary" onClick={() => setOpen(false)}>{isRtl ? "احجز مساحتك (تسجيل حساب)" : "Get your space (Sign up)"}</Link></nav>}
  </header>;
}