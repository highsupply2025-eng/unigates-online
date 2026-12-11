import { Link, useLocation } from "react-router-dom";
import { ArrowUpLeft, Facebook, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cloudSpaces } from "@/lib/cloudSpaces";

export default function CloudFooter() {
  const { isRtl } = useLanguage();
  const { pathname } = useLocation();
  if (pathname !== "/" && pathname !== "/index") {
    return null;
  }
  const socialIcons = [
    { name: "Facebook", Icon: Facebook },
    { name: "X", Icon: Twitter },
    { name: "Instagram", Icon: Instagram },
    { name: "LinkedIn", Icon: Linkedin },
    { name: "YouTube", Icon: Youtube },
  ];

  return (
    <footer className="cloud-footer">
      <div className="cloud-footer-main">
        <div className="space-y-4">
          <Link to="/" className="inline-flex items-center gap-3 text-foreground group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-md shadow-emerald-700/20 shrink-0">
              <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M7 11V21C7 25.4183 10.5817 29 15 29C19.4183 29 23 25.4183 23 21V11" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
                <path d="M33 14.5C31.2 12.3 28.5 11 25.5 11C20.2533 11 16 15.2533 16 20.5C16 25.7467 20.2533 30 25.5 30C30.1 30 33.5 26.8 33.8 22.2H26.2" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span dir="ltr" className="text-2xl sm:text-3xl font-black tracking-tight inline-flex items-start">
              <span>UNIGATES</span>
              <sup className="text-xs font-extrabold text-primary ms-0.5 mt-1">®</sup>
            </span>
          </Link>
          <p className="text-sm sm:text-base leading-relaxed text-foreground/80 font-medium max-w-md">
            {isRtl
              ? "مساحات سحابية مجانية لمؤسسات تصنع مستقبل التعليم."
              : "Free cloud spaces for institutions shaping the future of education."}
          </p>
          <a
            className="inline-flex gap-2 items-center text-sm sm:text-base font-bold text-foreground hover:text-primary transition-colors"
            href="mailto:darobaid@unigates.online"
          >
            <span>darobaid@unigates.online</span>
            <ArrowUpLeft size={16} />
          </a>

          {/* Social Media Icons (Display only - non-opening) */}
          <div className="pt-2">
            <p className="text-xs font-bold text-muted-foreground mb-2.5">
              {isRtl ? "تابعنا عبر منصات التواصل" : "Follow us on social media"}
            </p>
            <div className="flex flex-wrap items-center gap-2.5" aria-label={isRtl ? "منصات التواصل الاجتماعي" : "Social media"}>
              {socialIcons.map(({ name, Icon }) => (
                <span
                  key={name}
                  role="img"
                  aria-label={name}
                  aria-disabled="true"
                  title={name}
                  className="w-10 h-10 rounded-xl border border-border bg-background/80 text-foreground/75 flex items-center justify-center select-none cursor-default shadow-xs"
                >
                  <Icon className="w-4 h-4" />
                </span>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h3>{isRtl ? "مساحتك السحابية" : "Your cloud space"}</h3>
          {cloudSpaces.map((s) => (
            <Link key={s.id} to={s.route}>
              {isRtl ? s.ar : s.en}
            </Link>
          ))}
        </div>

        <div>
          <h3>{isRtl ? "عن UNIGATES" : "About UNIGATES"}</h3>
          <Link to="/contact">{isRtl ? "تواصل معنا" : "Contact"}</Link>
          <Link to="/help-center">{isRtl ? "مركز المساعدة" : "Help center"}</Link>
          <Link to="/terms">{isRtl ? "الشروط والأحكام" : "Terms"}</Link>
          <Link to="/privacy">{isRtl ? "سياسة الخصوصية" : "Privacy"}</Link>
          <Link to="/refund">{isRtl ? "سياسة الاسترداد" : "Refund policy"}</Link>
          <a href="https://unicourse.site" target="_blank" rel="noopener noreferrer">unicourse.site</a>
          <a href="https://unibook.store" target="_blank" rel="noopener noreferrer">unibook.store</a>
        </div>
      </div>

      <div className="cloud-footer-bottom">
        <span>
          {isRtl
            ? "© 2026 UNIGATES · دار عبيد للنشر والتوزيع والطباعة ش.ذ.م.م."
            : "© 2026 UNIGATES · Dar Obeid Publishing, Distribution & Printing LLC."}
        </span>
        <span>
          {isRtl
            ? "منصة تعليمية سحابية مجانية متكاملة لإدارة المؤسسات"
            : "Integrated free cloud education platform for institutions"}
        </span>
      </div>
    </footer>
  );
}