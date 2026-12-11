import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound, User, Mail, Lock, Loader2, ShieldCheck, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { localizeErrorMessage } from "@/lib/localizeError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CloudHeader from "@/components/cloud/CloudHeader";

export default function WorkspaceJoin() {
  const { dir, isRtl } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const ar = (a: string, e: string) => (isRtl ? a : e);

  const [code, setCode] = useState((searchParams.get("code") || "").trim().toUpperCase());
  const [invite, setInvite] = useState<any | null>(null);
  const [institutionName, setInstitutionName] = useState("");
  const [checking, setChecking] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const lookupInvite = async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    setChecking(true);
    try {
      const { data, error } = await (supabase.from("workspace_invitations" as any) as any)
        .select("*")
        .eq("code", clean)
        .eq("used", false)
        .maybeSingle();
      if (error || !data) {
        setInvite(null);
        toast({
          title: ar("كود الدعوة غير صالح أو مستخدم", "Invalid or used invite code"),
          variant: "destructive",
        });
        return;
      }
      setInvite(data);
      const { data: inst } = await supabase
        .from("college_registrations")
        .select("college_name")
        .eq("id", data.institution_id)
        .maybeSingle();
      setInstitutionName(inst?.college_name || "");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (code) lookupInvite(code);
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite || !fullName.trim() || !email.trim() || password.length < 8) return;
    setSubmitting(true);
    try {
      const targetEmail = email.trim().toLowerCase();
      let userId: string | null = null;

      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: targetEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role: invite.role_category === "student" ? "student" : "lecturer",
            institution_id: invite.institution_id,
          },
        },
      });
      if (signUpErr) {
        const lower = (signUpErr.message || "").toLowerCase();
        if (lower.includes("already registered") || lower.includes("already exists")) {
          const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
            email: targetEmail,
            password,
          });
          if (signInErr) throw signInErr;
          userId = signInData.user?.id || null;
        } else {
          throw signUpErr;
        }
      } else {
        userId = signUpData.user?.id || null;
      }

      if (!userId) throw new Error(ar("تعذر إنشاء الحساب", "Failed to create account"));

      await (supabase.from("workspace_members" as any) as any).insert({
        institution_id: invite.institution_id,
        user_id: userId,
        full_name: fullName.trim(),
        email: targetEmail,
        role_category: invite.role_category,
        job_title: invite.job_title,
        permissions: invite.permissions,
        exam_approval_level: invite.exam_approval_level || 0,
      });

      await (supabase.from("workspace_invitations" as any) as any)
        .update({ used: true, used_by: userId, used_at: new Date().toISOString() })
        .eq("id", invite.id);

      // Assign digital books from approved institution orders if specified on student invite
      const assignedOrderIds: string[] = Array.isArray(invite.assigned_book_order_ids)
        ? invite.assigned_book_order_ids
        : [];
      if (invite.role_category === "student" && assignedOrderIds.length > 0) {
        for (const orderId of assignedOrderIds) {
          const { data: ord } = await (supabase.from("institution_book_orders" as any) as any)
            .select("id, book_id, book_title, quantity, used_copies, status")
            .eq("id", orderId)
            .eq("institution_id", invite.institution_id)
            .maybeSingle();
          if (ord && ord.status === "approved" && ord.used_copies < ord.quantity) {
            await (supabase.from("student_assigned_books" as any) as any).insert({
              institution_id: invite.institution_id,
              order_id: ord.id,
              book_id: ord.book_id,
              book_title: ord.book_title,
              student_email: targetEmail,
              student_user_id: userId,
              invitation_id: invite.id,
            });
            await (supabase.from("institution_book_orders" as any) as any)
              .update({ used_copies: ord.used_copies + 1 })
              .eq("id", ord.id);
          }
        }
      }

      toast({ title: ar("تم الانضمام بنجاح إلى مساحة المؤسسة", "Successfully joined institution workspace") });
      navigate("/workspace", { replace: true });
    } catch (err) {
      toast({
        title: ar("تعذر إتمام الانضمام", "Join Failed"),
        description: localizeErrorMessage(err, isRtl),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cloud-site min-h-screen bg-gradient-to-br from-emerald-50/70 via-background to-teal-50/50 text-foreground flex flex-col font-sans" dir={dir}>
      <CloudHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-lg w-full bg-white border border-emerald-500/20 rounded-3xl shadow-2xl shadow-emerald-950/10 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-lg">
              <KeyRound className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-slate-900">{ar("الانضمام عبر كود الدعوة", "Join via Invite Code")}</h1>
            <p className="text-xs text-slate-500 font-semibold">
              {ar("أدخل كود الدعوة المرسل من إدارة المؤسسة للدخول مباشرة إلى مساحتكم المستقلة", "Enter the one-time code sent by your institution")}
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              dir="ltr"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="UG-XXXXXX"
              className="h-11 rounded-xl font-mono font-bold text-center"
            />
            <Button type="button" onClick={() => lookupInvite(code)} disabled={checking} className="h-11 px-5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white font-black">
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : ar("تحقق", "Verify")}
            </Button>
          </div>

          {invite && (
            <form onSubmit={handleJoin} className="space-y-4 pt-2 border-t border-slate-100">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {institutionName ? `${institutionName} — ` : ""}
                  {invite.job_title} ({invite.role_category === "student" ? ar("طالب", "Student") : ar("هيئة تدريس / إدارة", "Staff")})
                </span>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-emerald-600" /> {ar("الاسم الكامل", "Full Name")}</Label>
                <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-emerald-600" /> {ar("البريد الإلكتروني", "Email")}</Label>
                <Input required type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-emerald-600" /> {ar("كلمة المرور (8 أحرف على الأقل)", "Password (8+ chars)")}</Label>
                <Input required type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 rounded-xl" />
              </div>
              <Button type="submit" disabled={submitting} className="w-full h-12 rounded-xl font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white gap-2">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{ar("تفعيل الحساب والدخول للمؤسسة", "Activate & Enter Workspace")}</span>
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
