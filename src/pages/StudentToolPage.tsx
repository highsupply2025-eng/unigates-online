import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import LanguageSelectorDropdown from "@/components/LanguageSelectorDropdown";
import { ThemeToggle } from "@/components/ThemeToggle";
import ugLogo from "@/assets/ug-logo.png";
import { EducationalToolWorkspace, type EducationalToolId } from "@/components/EducationalToolWorkspace";

interface StudentToolPageProps {
  toolId: EducationalToolId;
}

const StudentToolPage = ({ toolId }: StudentToolPageProps) => {
  const { dir } = useLanguage();
  const isRtl = dir === "rtl";
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string>("guest");
  const [courses, setCourses] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      const { data: subs } = await supabase
        .from("user_subscriptions")
        .select("course_id")
        .eq("user_id", user.id)
        .eq("status", "active");
      const subIds = (subs || []).map((s: any) => s.course_id).filter(Boolean);
      if (subIds.length > 0) {
        const { data: cData } = await supabase
          .from("courses")
          .select("id, title_ar, title_en")
          .in("id", subIds);
        setCourses(cData || []);
      }
    })();
  }, []);

  return (
    <div dir={dir} className="min-h-screen bg-background flex flex-col institution-admin-scope transition-colors duration-300">
      <header className="border-b border-primary/20 px-3 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-primary/15 via-primary/10 to-transparent sticky top-0 z-30 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-lg p-0.5 bg-gradient-to-br from-teal-400 via-teal-600 to-indigo-600 shrink-0">
              <img src={ugLogo} alt="UNIGATES" className="w-full h-full object-cover rounded-[14px]" />
            </div>
            <h1 className="text-base sm:text-lg font-black text-foreground truncate">
              {isRtl ? "بوابة الطالب التعليمية" : "Student Learning Portal"}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSelectorDropdown className="h-9 px-2.5 text-xs bg-background/60 border-primary/20" />
            <ThemeToggle className="h-9 w-9 p-0 rounded-xl" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/student/dashboard")}
              className="h-9 px-3 rounded-xl font-bold text-xs gap-1.5 border-primary/20"
            >
              {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              <span>{isRtl ? "لوحة الطالب" : "Dashboard"}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 py-6 sm:py-8">
        <EducationalToolWorkspace
          toolId={toolId}
          userId={userId}
          isRtl={isRtl}
          courses={courses}
        />
      </main>
    </div>
  );
};

export default StudentToolPage;
