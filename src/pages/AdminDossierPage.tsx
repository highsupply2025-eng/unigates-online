import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { localizeErrorMessage } from "@/lib/localizeError";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function extractUrls(text?: string | null): string[] {
  if (!text) return [];
  const matches = text.match(/https?:\/\/[^\s"'<>]+/g);
  return matches ? Array.from(new Set(matches)) : [];
}

function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url) || url.includes("signup-logos") || url.includes("avatars");
}

export default function AdminDossierPage() {
  const { kind, id } = useParams<{ kind: "institution" | "member"; id: string }>();
  const navigate = useNavigate();
  const { dir, isRtl } = useLanguage();
  const { toast } = useToast();
  const ar = (a: string, e: string) => (isRtl ? a : e);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [inst, setInst] = useState<any | null>(null);
  const [instMembers, setInstMembers] = useState<any[]>([]);
  const [instOrders, setInstOrders] = useState<any[]>([]);
  const [member, setMember] = useState<any | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate("/ug-portal-gate", { replace: true });
          return;
        }
        const userEmail = (user.email || "").toLowerCase();
        const [{ data: roles }, { data: prof }] = await Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin"),
          supabase.from("profiles").select("role").or(`user_id.eq.${user.id},id.eq.${user.id}`).maybeSingle(),
        ]);
        const isAdmin =
          (roles && roles.length > 0) ||
          prof?.role === "admin" ||
          user.user_metadata?.role === "admin" ||
          userEmail === "darobaid@unigates.online" ||
          userEmail === "highsupply2025@gmail.com" ||
          userEmail.startsWith("admin@");

        if (!isAdmin) {
          navigate("/ug-portal-gate", { replace: true });
          return;
        }

        if (kind === "institution" && id) {
          const [regRes, memRes, ordRes] = await Promise.all([
            supabase.from("college_registrations").select("*").eq("id", id).maybeSingle(),
            (supabase.from("workspace_members" as any) as any).select("*").eq("institution_id", id).order("created_at", { ascending: false }),
            (supabase.from("institution_book_orders" as any) as any).select("*").eq("institution_id", id).order("created_at", { ascending: false }),
          ]);
          if (active) {
            setInst(regRes.data || null);
            setInstMembers(memRes.data || []);
            setInstOrders(ordRes.data || []);
          }
        } else if (kind === "member" && id) {
          const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
          if (active) setMember(data || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [kind, id]);

  const handleDecision = async (approve: boolean) => {
    if (!inst) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("review_college_registration" as any, {
        _registration_id: inst.id,
        _decision: approve ? "approved" : "rejected",
      });
      if (error) {
        const { error: updErr } = await supabase
          .from("college_registrations")
          .update({ status: approve ? "approved" : "rejected" })
          .eq("id", inst.id);
        if (updErr) throw updErr;
      }
      setInst((prev: any) => (prev ? { ...prev, status: approve ? "approved" : "rejected" } : null));
      toast({ title: approve ? ar("تم اعتماد المؤسسة بنجاح", "Institution Approved") : ar("تم رفض الطلب", "Application Rejected") });
    } catch (err) {
      toast({ title: ar("تعذر تنفيذ القرار", "Action Failed"), description: localizeErrorMessage(err, isRtl), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const instAttachments = useMemo(() => {
    if (!inst) return [];
    const list: { label: string; url: string }[] = [];
    if (inst.logo_url) list.push({ label: ar("شعار المؤسسة الرسمي", "Official Logo"), url: inst.logo_url });
    const urlsFromNotes = extractUrls(`${inst.message || ""}\n${inst.notes || ""}`);
    urlsFromNotes.forEach((u, idx) => {
      if (u !== inst.logo_url && !u.includes("maps.google")) {
        list.push({ label: ar(`مرفق / صورة (${idx + 1})`, `Attachment (${idx + 1})`), url: u });
      }
    });
    return list;
  }, [inst, isRtl]);

  const memberAttachments = useMemo(() => {
    if (!member) return [];
    const list: { label: string; url: string }[] = [];
    if (member.avatar_url) list.push({ label: ar("الصورة الشخصية", "Profile Avatar"), url: member.avatar_url });
    if (member.live_photo_url && member.live_photo_url !== member.avatar_url) {
      list.push({ label: ar("الصورة الحية", "Live Photo"), url: member.live_photo_url });
    }
    if (member.id_photo_url) list.push({ label: ar("صورة إثبات الهوية / الجواز", "ID / Passport Document"), url: member.id_photo_url });
    if (member.uni_cert_url) list.push({ label: ar("الشهادة الجامعية / العلمية", "University Certificate"), url: member.uni_cert_url });
    if (Array.isArray(member.additional_certs)) {
      member.additional_certs.forEach((u: string, i: number) => {
        if (u) list.push({ label: ar(`شهادة إضافية (${i + 1})`, `Additional Certificate (${i + 1})`), url: u });
      });
    }
    return list;
  }, [member, isRtl]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50/60 via-background to-teal-50/40">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50/50 via-background to-teal-50/40 text-foreground" dir={dir}>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-emerald-500/15 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/ug-portal-gate")}
          className="rounded-xl gap-2 font-black border-emerald-500/30 text-emerald-700 hover:bg-emerald-50"
        >
          {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{ar("العودة إلى لوحة الإدارة", "Back to Admin Console")}</span>
        </Button>
        <div className="flex items-center gap-2 text-xs font-black text-emerald-700">
          <ShieldCheck className="w-4 h-4" />
          <span>{ar("صفحة الملف الكامل", "Full Dossier View")}</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        {kind === "institution" && inst ? (
          <>
            {/* Institution Hero Card */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {inst.logo_url ? (
                  <img src={inst.logo_url} alt="" className="w-16 h-16 rounded-2xl object-contain border border-slate-200 p-1 shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-md shrink-0">
                    <Building2 className="w-8 h-8" />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900">{inst.college_name}</h1>
                    <Badge className={inst.status === "approved" ? "bg-emerald-100 text-emerald-800" : inst.status === "rejected" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}>
                      {inst.status === "approved" ? ar("معتمد", "Approved") : inst.status === "rejected" ? ar("مرفوض", "Rejected") : ar("قيد المراجعة", "Pending")}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold">
                    {ar("ملف المؤسسة الشامل — كافة البيانات والصور والمرفقات", "Complete Institution Dossier, Photos & Attachments")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {inst.status !== "approved" && (
                  <Button disabled={busy} onClick={() => handleDecision(true)} className="rounded-xl font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white gap-1.5">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{ar("موافقة واعتماد الحساب", "Approve Account")}</span>
                  </Button>
                )}
                {inst.status !== "rejected" && (
                  <Button variant="outline" disabled={busy} onClick={() => handleDecision(false)} className="rounded-xl font-bold text-rose-600 border-rose-200 hover:bg-rose-50 gap-1.5">
                    <X className="w-4 h-4" />
                    <span>{ar("رفض الطلب", "Reject")}</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Key Information Grid */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm space-y-4">
              <h2 className="text-sm font-black text-slate-900">{ar("البيانات الأساسية للمؤسسة", "Core Institution Details")}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1 flex items-center gap-1"><User className="w-3.5 h-3.5 text-emerald-600" /> {ar("المسؤول / العميد", "Dean / Manager")}</div>
                  <div className="font-black text-slate-900 text-sm">{inst.dean_name}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1 flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-emerald-600" /> {ar("البريد الإلكتروني", "Email")}</div>
                  <div className="font-black text-slate-900 text-sm break-all" dir="ltr">{inst.email}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1 flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-emerald-600" /> {ar("رقم الهاتف", "Phone")}</div>
                  <div className="font-black text-slate-900 text-sm" dir="ltr">{inst.phone}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-600" /> {ar("المدينة والعنوان", "Address")}</div>
                  <div className="font-black text-slate-900 text-sm">{inst.city}{inst.address ? ` - ${inst.address}` : ""}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1 flex items-center gap-1"><Users className="w-3.5 h-3.5 text-emerald-600" /> {ar("عدد الطلاب التقريبي", "Student Count")}</div>
                  <div className="font-black text-slate-900 text-sm">{inst.student_count || 0}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1 flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-emerald-600" /> {ar("تاريخ التسجيل", "Submitted")}</div>
                  <div className="font-black text-slate-900 text-sm">{new Date(inst.created_at).toLocaleDateString(isRtl ? "ar-EG" : "en-US")}</div>
                </div>
              </div>
            </div>

            {/* Photos & Attached Documents */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm space-y-4">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>{ar("الصور والملفات المرفقة", "Attached Photos & Files")} ({instAttachments.length})</span>
              </h2>
              {instAttachments.length === 0 ? (
                <p className="text-xs text-slate-500 font-semibold">{ar("لا توجد صور أو ملفات مرفقة في هذا الطلب", "No photos or files attached")}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {instAttachments.map((att, idx) => (
                    <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex flex-col">
                      {isImageUrl(att.url) ? (
                        <img src={att.url} alt={att.label} className="w-full h-44 object-contain bg-white border-b border-slate-200 p-2" />
                      ) : (
                        <div className="h-44 flex items-center justify-center bg-slate-100 border-b border-slate-200">
                          <FileText className="w-10 h-10 text-emerald-600" />
                        </div>
                      )}
                      <div className="p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 truncate">{att.label}</span>
                        <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-xs font-black text-emerald-700 inline-flex items-center gap-1 hover:underline shrink-0">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{ar("فتح", "Open")}</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Full Text Dossier */}
            {(inst.message || inst.notes) && (
              <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm space-y-3">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>{ar("كامل بيانات ملف التسجيل والتراخيص", "Full Registration Dossier & Licenses")}</span>
                </h2>
                <pre className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed font-sans">
                  {inst.message || inst.notes}
                </pre>
              </div>
            )}

            {/* Members & Book Orders Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-black text-slate-900">{ar("الأعضاء والطلاب المسجلون بالمؤسسة", "Members & Students")} ({instMembers.length})</h3>
                {instMembers.length === 0 ? (
                  <p className="text-xs text-slate-500">{ar("لا يوجد أعضاء مسجلون بعد", "No members yet")}</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {instMembers.map((m) => (
                      <div key={m.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-black text-slate-900">{m.full_name}</div>
                          <div className="text-slate-500">{m.job_title}</div>
                        </div>
                        <Badge variant="outline" className="text-[10px]">{m.role_category}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-black text-slate-900">{ar("طلبات الكتب الرقمية للمؤسسة", "Digital Book Orders")} ({instOrders.length})</h3>
                {instOrders.length === 0 ? (
                  <p className="text-xs text-slate-500">{ar("لا توجد طلبات كتب بعد", "No book orders yet")}</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {instOrders.map((o) => (
                      <div key={o.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-black text-slate-900">{o.book_title}</div>
                          <div className="text-slate-500">{o.quantity} {ar("نسخة", "copies")} · {o.total_price} {o.currency}</div>
                        </div>
                        <Badge className="text-[10px]">{o.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : kind === "member" && member ? (
          <>
            {/* Member Hero Card */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm flex items-center gap-4">
              {member.avatar_url || member.live_photo_url ? (
                <img src={member.avatar_url || member.live_photo_url} alt="" className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0" />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shrink-0">
                  <User className="w-8 h-8" />
                </div>
              )}
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900">{member.full_name || member.email}</h1>
                <div className="flex items-center gap-2 pt-1">
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">{member.role || ar("عضو", "Member")}</Badge>
                  {member.verification_status && <Badge variant="outline" className="text-xs">{member.verification_status}</Badge>}
                </div>
              </div>
            </div>

            {/* Member Info Grid */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm space-y-4">
              <h2 className="text-sm font-black text-slate-900">{ar("البيانات الشخصية والأكاديمية", "Personal & Academic Details")}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1">{ar("البريد الإلكتروني", "Email")}</div>
                  <div className="font-black text-slate-900 break-all" dir="ltr">{member.email || "-"}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1">{ar("رقم الهاتف", "Phone")}</div>
                  <div className="font-black text-slate-900" dir="ltr">{member.phone || "-"}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1">{ar("الدولة", "Country")}</div>
                  <div className="font-black text-slate-900">{member.country || "-"}</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500 font-bold mb-1">{ar("رقم الهوية / الجواز", "ID / Passport")}</div>
                  <div className="font-black text-slate-900" dir="ltr">{member.id_number || "-"}</div>
                </div>
                {member.created_at && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-bold mb-1">{ar("تاريخ التسجيل", "Registered")}</div>
                    <div className="font-black text-slate-900">{new Date(member.created_at).toLocaleDateString(isRtl ? "ar-EG" : "en-US")}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Member Photos & Certificates */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-6 shadow-sm space-y-4">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>{ar("الصور والشهادات والملفات المرفقة", "Uploaded Photos & Certificates")} ({memberAttachments.length})</span>
              </h2>
              {memberAttachments.length === 0 ? (
                <p className="text-xs text-slate-500 font-semibold">{ar("لا توجد صور أو شهادات مرفقة لهذا الحساب", "No uploaded photos or certificates")}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {memberAttachments.map((att, idx) => (
                    <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex flex-col">
                      {isImageUrl(att.url) ? (
                        <img src={att.url} alt={att.label} className="w-full h-44 object-contain bg-white border-b border-slate-200 p-2" />
                      ) : (
                        <div className="h-44 flex items-center justify-center bg-slate-100 border-b border-slate-200">
                          <FileText className="w-10 h-10 text-emerald-600" />
                        </div>
                      )}
                      <div className="p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 truncate">{att.label}</span>
                        <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-xs font-black text-emerald-700 inline-flex items-center gap-1 hover:underline shrink-0">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{ar("فتح", "Open")}</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-3xl border border-emerald-500/15 p-12 text-center text-slate-500 font-bold">
            {ar("لم يتم العثور على الملف المطلوب", "Requested dossier was not found")}
          </div>
        )}
      </main>
    </div>
  );
}
