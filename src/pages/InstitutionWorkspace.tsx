import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Users,
  UserPlus,
  Link2,
  Copy,
  Check,
  Radio,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  MessageSquare,
  Video,
  Send,
  LogOut,
  Loader2,
  ShieldCheck,
  Trash2,
  Plus,
  ExternalLink,
  X,
  RefreshCw,
  Library,
  Award,
  ShoppingCart,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { localizeErrorMessage } from "@/lib/localizeError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

interface Permissions {
  manage_education?: boolean;
  create_live: boolean;
  upload_lecture: boolean;
  upload_assignment: boolean;
  manage_exams: boolean;
  approve_exam_results: boolean;
}

const DEFAULT_PERMS: Permissions = {
  manage_education: false,
  create_live: false,
  upload_lecture: false,
  upload_assignment: false,
  manage_exams: false,
  approve_exam_results: false,
};

const FULL_PERMS: Permissions = {
  manage_education: true,
  create_live: true,
  upload_lecture: true,
  upload_assignment: true,
  manage_exams: true,
  approve_exam_results: true,
};

interface InstitutionInfo {
  id: string;
  college_name: string;
  logo_url: string | null;
  type: string | null;
  dean_name: string;
  email: string;
}

interface MemberRow {
  id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  role_category: "admin" | "staff" | "student";
  job_title: string;
  permissions: Permissions;
  exam_approval_level: number;
  created_at: string;
}

interface InviteRow {
  id: string;
  code: string;
  role_category: "staff" | "student";
  job_title: string;
  permissions: Permissions;
  exam_approval_level: number;
  used: boolean;
  created_at: string;
}

interface ContentItem {
  id: string;
  kind: "live" | "lecture" | "assignment" | "exam";
  title: string;
  description: string | null;
  url: string | null;
  created_by_name: string | null;
  created_at: string;
}

interface ExamResultRow {
  id: string;
  exam_title: string;
  student_name: string;
  score: number;
  max_score: number;
  current_level: number;
  max_level: number;
  status: "pending" | "approved" | "rejected";
  approvals: { level: number; by: string; title: string; decision: string; at: string }[];
  created_at: string;
}

interface ChatMessage {
  id: string;
  sender_id: string | null;
  sender_name: string;
  sender_title: string;
  body: string;
  kind: "text" | "video_call";
  room_url: string | null;
  created_at: string;
}

interface LibraryBookRow {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  price_per_copy: number;
  currency: string;
  cover_url: string | null;
  file_url: string | null;
  active: boolean;
}

interface BookOrderRow {
  id: string;
  institution_id: string;
  book_id: string;
  book_title: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  currency: string;
  payment_reference: string | null;
  status: "pending" | "approved" | "rejected";
  used_copies: number;
  created_at: string;
}

function generateInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "UG-";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export default function InstitutionWorkspace() {
  const { dir, isRtl } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const ar = (a: string, e: string) => (isRtl ? a : e);

  const [booting, setBooting] = useState(true);
  const [institution, setInstitution] = useState<InstitutionInfo | null>(null);
  const [me, setMe] = useState<{
    id: string;
    name: string;
    email: string;
    role_category: "admin" | "staff" | "student";
    job_title: string;
    permissions: Permissions;
    exam_approval_level: number;
  } | null>(null);

  const [tab, setTab] = useState<"members" | "education" | "exams" | "approved_results" | "library" | "chat">("members");
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [results, setResults] = useState<ExamResultRow[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [catalogBooks, setCatalogBooks] = useState<LibraryBookRow[]>([]);
  const [bookOrders, setBookOrders] = useState<BookOrderRow[]>([]);
  const [selectedBookOrderIds, setSelectedBookOrderIds] = useState<string[]>([]);
  const [orderQtyMap, setOrderQtyMap] = useState<Record<string, string>>({});
  const [orderRefMap, setOrderRefMap] = useState<Record<string, string>>({});
  const [submittingOrderId, setSubmittingOrderId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Invite creator form
  const [invRoleCategory, setInvRoleCategory] = useState<"staff" | "student">("staff");
  const [invJobTitle, setInvJobTitle] = useState("");
  const [invPerms, setInvPerms] = useState<Permissions>({ ...DEFAULT_PERMS });
  const [invApprovalLevel, setInvApprovalLevel] = useState<number>(1);
  const [creatingInv, setCreatingInv] = useState(false);

  // Content creator form
  const [itemKind, setItemKind] = useState<"live" | "lecture" | "assignment" | "exam">("lecture");
  const [itemTitle, setItemTitle] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [savingItem, setSavingItem] = useState(false);

  // Chat state
  const [chatText, setChatText] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isAdmin = me?.role_category === "admin";

  const canAccessEducation = Boolean(
    isAdmin ||
    me?.role_category === "student" ||
    me?.permissions?.manage_education ||
    me?.permissions?.create_live ||
    me?.permissions?.upload_lecture ||
    me?.permissions?.upload_assignment ||
    me?.permissions?.manage_exams
  );
  const canCreateLive = Boolean(isAdmin || me?.permissions?.create_live);
  const canUploadLecture = Boolean(isAdmin || me?.permissions?.upload_lecture);
  const canUploadAssignment = Boolean(isAdmin || me?.permissions?.upload_assignment);
  const canManageExams = Boolean(isAdmin || me?.permissions?.manage_exams);
  const canApproveResults = Boolean(isAdmin || me?.permissions?.approve_exam_results);
  const hasChatParticipants = Boolean(
    me &&
      (members.some((m) => (m.email || "").toLowerCase() !== me.email.toLowerCase()) ||
        (!isAdmin && members.length > 0))
  );

  const loadWorkspaceData = async (instId: string) => {
    const [mRes, iRes, itemRes, rRes, msgRes, booksRes, ordersRes] = await Promise.all([
      (supabase.from("workspace_members" as any) as any).select("*").eq("institution_id", instId).order("created_at", { ascending: true }),
      (supabase.from("workspace_invitations" as any) as any).select("*").eq("institution_id", instId).order("created_at", { ascending: false }),
      (supabase.from("workspace_items" as any) as any).select("*").eq("institution_id", instId).order("created_at", { ascending: false }),
      (supabase.from("workspace_exam_results" as any) as any).select("*").eq("institution_id", instId).order("created_at", { ascending: false }),
      (supabase.from("workspace_messages" as any) as any).select("*").eq("institution_id", instId).order("created_at", { ascending: true }).limit(200),
      (supabase.from("platform_library_books" as any) as any).select("*").eq("active", true).order("created_at", { ascending: false }),
      (supabase.from("institution_book_orders" as any) as any).select("*").eq("institution_id", instId).order("created_at", { ascending: false }),
    ]);
    if (mRes.data) setMembers(mRes.data);
    if (iRes.data) setInvites(iRes.data);
    if (itemRes.data) setItems(itemRes.data);
    if (rRes.data) setResults(rRes.data);
    if (msgRes.data) setMessages(msgRes.data);
    if (booksRes.data) setCatalogBooks(booksRes.data);
    if (ordersRes.data) setBookOrders(ordersRes.data);
  };

  useEffect(() => {
    let active = true;
    const boot = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate("/login", { replace: true });
          return;
        }
        const userEmail = (user.email || "").toLowerCase();

        // 1. Check if user owns an approved institution in college_registrations
        const { data: ownInst } = await supabase
          .from("college_registrations")
          .select("id, college_name, logo_url, type, dean_name, email, status")
          .ilike("email", userEmail)
          .limit(1)
          .maybeSingle();

        if (ownInst && ownInst.status === "approved") {
          if (!active) return;
          setInstitution(ownInst as InstitutionInfo);
          setMe({
            id: user.id,
            name: ownInst.dean_name || user.user_metadata?.full_name || userEmail,
            email: userEmail,
            role_category: "admin",
            job_title: ar("إدارة المؤسسة", "Institution Administration"),
            permissions: FULL_PERMS,
            exam_approval_level: 3,
          });
          await loadWorkspaceData(ownInst.id);
          return;
        }

        // 2. Otherwise check if user is a member of an isolated institution in workspace_members
        const { data: memberRow } = await (supabase.from("workspace_members" as any) as any)
          .select("*")
          .or(`user_id.eq.${user.id},email.eq.${userEmail}`)
          .limit(1)
          .maybeSingle();

        if (memberRow?.institution_id) {
          const { data: parentInst } = await supabase
            .from("college_registrations")
            .select("id, college_name, logo_url, type, dean_name, email")
            .eq("id", memberRow.institution_id)
            .maybeSingle();

          if (parentInst && active) {
            setInstitution(parentInst as InstitutionInfo);
            setMe({
              id: user.id,
              name: memberRow.full_name || userEmail,
              email: userEmail,
              role_category: memberRow.role_category,
              job_title: memberRow.job_title,
              permissions: memberRow.permissions || DEFAULT_PERMS,
              exam_approval_level: memberRow.exam_approval_level || 0,
            });
            setTab(memberRow.role_category === "admin" ? "members" : "education");
            await loadWorkspaceData(parentInst.id);
            return;
          }
        }

        toast({
          title: ar("لا توجد مساحة معتمدة", "No Approved Workspace"),
          description: ar("حسابك بانتظار اعتماد إدارة المنصة أو الانضمام عبر رابط دعوة.", "Your account is pending approval or invite code."),
          variant: "destructive",
        });
        navigate("/login", { replace: true });
      } finally {
        if (active) setBooting(false);
      }
    };
    boot();
    return () => { active = false; };
  }, []);

  // Poll chat messages softly when chat tab is active
  useEffect(() => {
    if (tab !== "chat" || !institution?.id) return;
    const t = window.setInterval(async () => {
      const { data } = await (supabase.from("workspace_messages" as any) as any)
        .select("*")
        .eq("institution_id", institution.id)
        .order("created_at", { ascending: true })
        .limit(200);
      if (data) setMessages(data);
    }, 5000);
    return () => window.clearInterval(t);
  }, [tab, institution?.id]);

  useEffect(() => {
    if (tab === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, tab]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    toast({ title: ar("تم النسخ بنجاح", "Copied to clipboard") });
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!institution || !me || !invJobTitle.trim()) {
      toast({ title: ar("اكتب المسمى الوظيفي أولاً", "Enter job title first"), variant: "destructive" });
      return;
    }
    setCreatingInv(true);
    try {
      const code = generateInviteCode();
      const finalPerms = invRoleCategory === "student" ? DEFAULT_PERMS : invPerms;
      const finalLevel =
        invRoleCategory === "staff" && invPerms.approve_exam_results ? invApprovalLevel : 0;

      const { data, error } = await (supabase.from("workspace_invitations" as any) as any)
        .insert({
          institution_id: institution.id,
          code,
          role_category: invRoleCategory,
          job_title: invJobTitle.trim(),
          permissions: finalPerms,
          exam_approval_level: finalLevel,
          assigned_book_order_ids: invRoleCategory === "student" ? selectedBookOrderIds : [],
          created_by: me.id,
        })
        .select("*")
        .single();
      if (error) throw error;
      setInvites((prev) => [data as InviteRow, ...prev]);
      setInvJobTitle("");
      setInvPerms({ ...DEFAULT_PERMS });
      setSelectedBookOrderIds([]);
      toast({ title: ar("تم إنشاء رابط وكود الدعوة بنجاح", "Invite link & code created") });
    } catch (err) {
      toast({
        title: ar("تعذر إنشاء الدعوة", "Failed to create invite"),
        description: localizeErrorMessage(err, isRtl),
        variant: "destructive",
      });
    } finally {
      setCreatingInv(false);
    }
  };

  const handleOrderBook = async (book: LibraryBookRow) => {
    if (!institution || !me) return;
    const qty = Math.max(1, parseInt(orderQtyMap[book.id] || "1", 10) || 1);
    const ref = (orderRefMap[book.id] || "").trim();
    setSubmittingOrderId(book.id);
    try {
      const { data, error } = await (supabase.from("institution_book_orders" as any) as any)
        .insert({
          institution_id: institution.id,
          institution_name: institution.college_name,
          book_id: book.id,
          book_title: book.title,
          quantity: qty,
          unit_price: book.price_per_copy,
          total_price: Number(book.price_per_copy) * qty,
          currency: book.currency,
          payment_reference: ref || null,
          status: "pending",
          used_copies: 0,
          created_by: me.id,
        })
        .select("*")
        .single();
      if (error) throw error;
      setBookOrders((prev) => [data as BookOrderRow, ...prev]);
      setOrderQtyMap((prev) => ({ ...prev, [book.id]: "1" }));
      setOrderRefMap((prev) => ({ ...prev, [book.id]: "" }));
      toast({
        title: ar("تم إرسال طلب شراء النسخ الرقمية للأدمن", "Book order sent to platform admin"),
        description: ar("سيتم تفعيل النسخ تلقائياً فور مراجعة واعتماد الدفع.", "Copies activate once admin approves payment."),
      });
    } catch (err) {
      toast({ title: ar("تعذر إرسال الطلب", "Order failed"), description: localizeErrorMessage(err, isRtl), variant: "destructive" });
    } finally {
      setSubmittingOrderId(null);
    }
  };

  const handleDeleteInvite = async (id: string) => {
    const { error } = await (supabase.from("workspace_invitations" as any) as any).delete().eq("id", id);
    if (!error) setInvites((prev) => prev.filter((x) => x.id !== id));
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!institution || !me || !itemTitle.trim()) return;
    setSavingItem(true);
    try {
      const { data, error } = await (supabase.from("workspace_items" as any) as any)
        .insert({
          institution_id: institution.id,
          kind: itemKind,
          title: itemTitle.trim(),
          description: itemDesc.trim() || null,
          url: itemUrl.trim() || null,
          created_by: me.id,
          created_by_name: `${me.name} (${me.job_title})`,
        })
        .select("*")
        .single();
      if (error) throw error;
      setItems((prev) => [data as ContentItem, ...prev]);
      setItemTitle("");
      setItemDesc("");
      setItemUrl("");
      toast({ title: ar("تم النشر بنجاح داخل مساحة المؤسسة", "Published to institution workspace") });
    } catch (err) {
      toast({
        title: ar("تعذر الحفظ", "Save failed"),
        description: localizeErrorMessage(err, isRtl),
        variant: "destructive",
      });
    } finally {
      setSavingItem(false);
    }
  };

  const handleResultDecision = async (row: ExamResultRow, approve: boolean) => {
    if (!me) return;
    const isFinalStage = row.current_level >= row.max_level;
    const nextApprovals = [
      ...(Array.isArray(row.approvals) ? row.approvals : []),
      {
        level: row.current_level,
        by: me.name,
        title: me.job_title,
        decision: approve ? "approved" : "rejected",
        at: new Date().toISOString(),
      },
    ];
    const patch = approve
      ? isFinalStage
        ? { status: "approved", approvals: nextApprovals }
        : { current_level: row.current_level + 1, approvals: nextApprovals }
      : { status: "rejected", approvals: nextApprovals };

    const { error } = await (supabase.from("workspace_exam_results" as any) as any)
      .update(patch)
      .eq("id", row.id);
    if (error) {
      toast({ title: ar("تعذر تحديث حالة الاعتماد", "Failed to update approval"), description: localizeErrorMessage(error, isRtl), variant: "destructive" });
      return;
    }
    setResults((prev) => prev.map((r) => (r.id === row.id ? { ...r, ...patch } as ExamResultRow : r)));
    toast({
      title: approve
        ? isFinalStage
          ? ar("تم الاعتماد النهائي لنتيجة الطالب", "Result finally approved")
          : ar(`تمت موافقة المرحلة ${row.current_level} والترقية للمرحلة التالية`, `Stage ${row.current_level} approved`)
        : ar("تم رفض النتيجة وإعادتها للمراجعة", "Result rejected"),
    });
  };

  const handleSendChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!institution || !me || !chatText.trim()) return;
    setSendingChat(true);
    try {
      const { data, error } = await (supabase.from("workspace_messages" as any) as any)
        .insert({
          institution_id: institution.id,
          sender_id: me.id,
          sender_name: me.name,
          sender_title: me.job_title,
          body: chatText.trim(),
          kind: "text",
        })
        .select("*")
        .single();
      if (error) throw error;
      setMessages((prev) => [...prev, data as ChatMessage]);
      setChatText("");
    } catch (err) {
      toast({ title: ar("تعذر إرسال الرسالة", "Failed to send"), description: localizeErrorMessage(err, isRtl), variant: "destructive" });
    } finally {
      setSendingChat(false);
    }
  };

  const handleStartVideoCall = async () => {
    if (!institution || !me) return;
    const roomSlug = `unigates-${institution.id.slice(0, 8)}-${Date.now().toString(36)}`;
    const roomUrl = `https://meet.jit.si/${roomSlug}`;
    const { data, error } = await (supabase.from("workspace_messages" as any) as any)
      .insert({
        institution_id: institution.id,
        sender_id: me.id,
        sender_name: me.name,
        sender_title: me.job_title,
        body: ar("بدأ اجتماع فيديو داخلي لأعضاء المؤسسة", "Started an internal video meeting"),
        kind: "video_call",
        room_url: roomUrl,
      })
      .select("*")
      .single();
    if (!error && data) {
      setMessages((prev) => [...prev, data as ChatMessage]);
      window.open(roomUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const availableItemKinds = useMemo(() => {
    const list: { id: "live" | "lecture" | "assignment" | "exam"; label: string }[] = [];
    if (canCreateLive) list.push({ id: "live", label: ar("بث مباشر", "Live Stream") });
    if (canUploadLecture) list.push({ id: "lecture", label: ar("محاضرة", "Lecture") });
    if (canUploadAssignment) list.push({ id: "assignment", label: ar("تكليف", "Assignment") });
    if (canManageExams) list.push({ id: "exam", label: ar("اختبار", "Exam") });
    return list;
  }, [canCreateLive, canUploadLecture, canUploadAssignment, canManageExams, isRtl]);

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50/70 via-background to-teal-50/50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!institution || !me) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50/50 via-background to-teal-50/40 text-foreground" dir={dir}>
      {/* Clean Workspace Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-emerald-500/15 px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {institution.logo_url ? (
            <img src={institution.logo_url} alt="" className="w-10 h-10 rounded-xl object-contain border border-emerald-200 p-1 shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-md shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black text-slate-900 truncate">{institution.college_name}</h1>
            <p className="text-[11px] text-emerald-700 font-bold truncate">
              {me.name} · {me.job_title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => loadWorkspaceData(institution.id)} className="rounded-xl gap-1.5 font-bold">
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{ar("تحديث", "Refresh")}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleSignOut} className="rounded-xl gap-1.5 font-bold text-rose-600 hover:bg-rose-50">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">{ar("خروج", "Sign Out")}</span>
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Icon Tiles Navigation */}
        <div className={`grid grid-cols-2 sm:grid-cols-3 ${isAdmin ? "lg:grid-cols-6" : "lg:grid-cols-5"} gap-3`}>
          {[
            { id: "members" as const, icon: UserPlus, ar: "الأعضاء والدعوات", en: "Members & Invites", show: true },
            { id: "education" as const, icon: BookOpen, ar: "العملية التعليمية", en: "Education", show: canAccessEducation },
            { id: "exams" as const, icon: ShieldCheck, ar: "اعتماد الاختبارات", en: "Approvals", show: canApproveResults },
            { id: "approved_results" as const, icon: Award, ar: "النتائج المعتمدة", en: "Approved Results", show: true },
            { id: "library" as const, icon: Library, ar: "المكتبة", en: "Library", show: isAdmin },
            { id: "chat" as const, icon: MessageSquare, ar: "الشات والفيديو", en: "Chat & Video", show: hasChatParticipants },
          ].filter((t) => t.show).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`group flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${
                  active
                    ? "bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white border-transparent shadow-lg shadow-emerald-700/20"
                    : "bg-white text-slate-700 border-emerald-500/15 hover:border-emerald-400 hover:shadow-sm"
                }`}
              >
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                  active ? "bg-white/20 text-white" : "bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white shadow-sm"
                }`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-black text-center leading-tight">{isRtl ? t.ar : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: MEMBERS & INVITE LINKS */}
        {tab === "members" && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {isAdmin && (
              <form onSubmit={handleCreateInvite} className="lg:col-span-2 bg-white rounded-3xl border border-emerald-500/15 p-5 shadow-sm space-y-4 h-fit">
                <div>
                  <h2 className="text-base font-black text-slate-900">{ar("إنشاء رابط دعوة جديد", "Create Invite Link")}</h2>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5">
                    {ar("خاص ومستقل بهذه المؤسسة فقط", "Strictly isolated to this institution")}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setInvRoleCategory("staff")}
                    className={`py-2 rounded-lg transition-all ${invRoleCategory === "staff" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
                  >
                    {ar("عضو هيئة تدريس / إدارة", "Faculty / Staff")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvRoleCategory("student")}
                    className={`py-2 rounded-lg transition-all ${invRoleCategory === "student" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
                  >
                    {ar("طالب", "Student")}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-800">{ar("المسمى الوظيفي للعضو", "Job Title / Role")}</Label>
                  <Input
                    required
                    value={invJobTitle}
                    onChange={(e) => setInvJobTitle(e.target.value)}
                    placeholder={invRoleCategory === "staff" ? ar("مثال: عميد الكلية، وكيل الكلية، دكتور...", "e.g. Dean, Vice Dean, Professor") : ar("مثال: طالب الفرقة الأولى", "e.g. First Year Student")}
                    className="h-11 rounded-xl"
                  />
                </div>

                {invRoleCategory === "student" && (
                  <div className="space-y-2.5 pt-1">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Library className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{ar("الكتب الدراسية للطالب (من رصيد المؤسسة المعتمد)", "Assign Books (from approved copies)")}</span>
                    </Label>
                    {bookOrders.filter((o) => o.status === "approved" && o.used_copies < o.quantity).length === 0 ? (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                        {ar("لا توجد نسخ رقمية معتمدة متاحة حالياً. يمكنك طلب الكتب من أيقونة «المكتبة» وبعد اعتماد الأدمن للدفع ستظهر هنا تلقائياً.", "No approved digital copies available yet. Order books from the Library tab.")}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {bookOrders
                          .filter((o) => o.status === "approved" && o.used_copies < o.quantity)
                          .map((o) => {
                            const remaining = o.quantity - o.used_copies;
                            const checked = selectedBookOrderIds.includes(o.id);
                            return (
                              <label key={o.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 cursor-pointer">
                                <div className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      setSelectedBookOrderIds((prev) =>
                                        e.target.checked ? [...prev, o.id] : prev.filter((id) => id !== o.id)
                                      );
                                    }}
                                    className="w-4 h-4 accent-emerald-600"
                                  />
                                  <span className="text-xs font-bold text-slate-800 truncate">{o.book_title}</span>
                                </div>
                                <Badge className="bg-white text-emerald-700 border-emerald-300 text-[10px] shrink-0">
                                  {ar(`متبقي ${remaining} من ${o.quantity}`, `${remaining}/${o.quantity} left`)}
                                </Badge>
                              </label>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}

                {invRoleCategory === "staff" && (
                  <div className="space-y-2.5 pt-1">
                    <Label className="text-xs font-bold text-slate-800 block">{ar("صلاحيات العضو", "Member Permissions")}</Label>
                    <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer hover:border-emerald-400">
                      <input
                        type="checkbox"
                        checked={Boolean(invPerms.manage_education)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setInvPerms((prev) => ({
                            ...prev,
                            manage_education: checked,
                            create_live: checked ? true : false,
                            upload_lecture: checked ? true : false,
                            upload_assignment: checked ? true : false,
                            manage_exams: checked ? true : false,
                          }));
                        }}
                        className="w-4 h-4 accent-emerald-600 rounded"
                      />
                      <span className="text-xs font-black text-emerald-900">
                        {isRtl ? "العملية التعليمية (كاملة: بث، محاضرات، تكليفات، اختبارات)" : "Education Process (Full Access)"}
                      </span>
                    </label>
                    {(
                      [
                        { key: "create_live", ar: "إنشاء بث مباشر", en: "Create live streams" },
                        { key: "upload_lecture", ar: "رفع محاضرة", en: "Upload lectures" },
                        { key: "upload_assignment", ar: "رفع تكليف", en: "Upload assignments" },
                        { key: "manage_exams", ar: "رفع / إنشاء اختبارات", en: "Create / upload exams" },
                        { key: "approve_exam_results", ar: "اعتماد الاختبارات (الموافقة على نتائج الاختبارات)", en: "Exam Approvals (Approve Results)" },
                      ] as const
                    ).map((p) => (
                      <label key={p.key} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:border-emerald-400">
                        <input
                          type="checkbox"
                          checked={Boolean(invPerms[p.key])}
                          onChange={(e) => setInvPerms((prev) => ({ ...prev, [p.key]: e.target.checked }))}
                          className="w-4 h-4 accent-emerald-600 rounded"
                        />
                        <span className="text-xs font-bold text-slate-800">{isRtl ? p.ar : p.en}</span>
                      </label>
                    ))}

                    {invPerms.approve_exam_results && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                        <Label className="text-xs font-black text-emerald-900 block">
                          {ar("مستوى الموافقة على الاختبارات", "Exam Approval Stage")}
                        </Label>
                        <select
                          value={invApprovalLevel}
                          onChange={(e) => setInvApprovalLevel(Number(e.target.value))}
                          className="w-full h-10 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-bold text-slate-800"
                        >
                          <option value={1}>{ar("المرحلة 1 — مراجعة أولية (مثال: دكتور المادة)", "Stage 1 — Initial Review")}</option>
                          <option value={2}>{ar("المرحلة 2 — مراجعة ثانية (مثال: رئيس القسم)", "Stage 2 — Department Head")}</option>
                          <option value={3}>{ar("المرحلة 3 — الاعتماد النهائي (مثال: عميد الكلية)", "Stage 3 — Final Approval (Dean)")}</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={creatingInv}
                  className="w-full h-11 rounded-xl font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white gap-2"
                >
                  {creatingInv ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                  <span>{ar("إصدار رابط وكود الدعوة", "Generate Invite Link")}</span>
                </Button>
              </form>
            )}

            <div className={isAdmin ? "lg:col-span-3 space-y-6" : "lg:col-span-5 space-y-6"}>
              {/* Active Invite Links */}
              {isAdmin && (
                <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-slate-900">{ar("روابط الدعوة الصادرة", "Issued Invite Links")} ({invites.length})</h3>
                  {invites.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">{ar("لم يتم إصدار روابط دعوة بعد", "No invite links yet")}</p>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto">
                      {invites.map((inv) => {
                        const joinUrl = `${window.location.origin}/workspace/join?code=${inv.code}`;
                        return (
                          <div key={inv.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black text-slate-900">{inv.job_title}</span>
                                <Badge variant="outline" className="text-[10px]">
                                  {inv.role_category === "student" ? ar("طالب", "Student") : ar("هيئة تدريس / إدارة", "Staff")}
                                </Badge>
                                {inv.exam_approval_level > 0 && (
                                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px]">
                                    {ar(`اعتماد مرحلة ${inv.exam_approval_level}`, `Approval Stage ${inv.exam_approval_level}`)}
                                  </Badge>
                                )}
                                <Badge className={inv.used ? "bg-slate-200 text-slate-600 text-[10px]" : "bg-amber-100 text-amber-800 text-[10px]"}>
                                  {inv.used ? ar("مستخدم", "Used") : ar("نشط لمرة واحدة", "Active")}
                                </Badge>
                              </div>
                              <div className="text-[11px] font-mono font-bold text-emerald-700" dir="ltr">{inv.code}</div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {!inv.used && (
                                <Button size="sm" variant="outline" onClick={() => copyText(joinUrl, inv.id)} className="h-8 rounded-lg text-[11px] font-bold gap-1">
                                  {copiedId === inv.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                  <span>{ar("نسخ الرابط", "Copy Link")}</span>
                                </Button>
                              )}
                              <Button size="sm" variant="ghost" onClick={() => handleDeleteInvite(inv.id)} className="h-8 w-8 p-0 text-rose-500">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Members Directory */}
              <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>{ar("أعضاء وطلاب المؤسسة", "Institution Members & Students")} ({members.length})</span>
                </h3>
                {members.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">{ar("سيظهر هنا كل عضو أو طالب يسجل عبر رابط الدعوة الخاص بكم", "Invited members and students will appear here")}</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {members.map((m) => (
                      <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-black text-slate-900">{m.full_name}</div>
                          <div className="text-xs text-slate-500">{m.job_title} · <span dir="ltr">{m.email}</span></div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                            {m.role_category === "student" ? ar("طالب", "Student") : m.role_category === "admin" ? ar("إدارة", "Admin") : ar("هيئة تدريس", "Staff")}
                          </Badge>
                          {m.exam_approval_level > 0 && (
                            <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700">
                              {ar(`اعتماد م${m.exam_approval_level}`, `Stage ${m.exam_approval_level}`)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EDUCATION TOOLS */}
        {tab === "education" && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {availableItemKinds.length > 0 && (
              <form onSubmit={handleCreateItem} className="lg:col-span-2 bg-white rounded-3xl border border-emerald-500/15 p-5 shadow-sm space-y-4 h-fit">
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  <span>{ar("إضافة محتوى تعليمي جديد", "Publish New Content")}</span>
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {availableItemKinds.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setItemKind(k.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        itemKind === k.id ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">{ar("العنوان", "Title")}</Label>
                  <Input required value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} className="h-11 rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">{ar("الوصف / التفاصيل", "Description")}</Label>
                  <Textarea rows={3} value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">{ar("رابط الفيديو / الملف / البث (اختياري)", "Link / Resource URL (optional)")}</Label>
                  <Input type="url" dir="ltr" value={itemUrl} onChange={(e) => setItemUrl(e.target.value)} placeholder="https://..." className="h-11 rounded-xl" />
                </div>
                <Button type="submit" disabled={savingItem} className="w-full h-11 rounded-xl font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white">
                  {savingItem ? <Loader2 className="w-4 h-4 animate-spin" /> : ar("نشر للمؤسسة", "Publish")}
                </Button>
              </form>
            )}

            <div className={availableItemKinds.length > 0 ? "lg:col-span-3 space-y-3" : "lg:col-span-5 space-y-3"}>
              {items.length === 0 ? (
                <div className="bg-white rounded-3xl border border-emerald-500/15 p-12 text-center text-slate-500 font-bold">
                  {ar("لا يوجد محتوى تعليمي مضاف بعد", "No educational content published yet")}
                </div>
              ) : (
                items.map((it) => {
                  const Icon = it.kind === "live" ? Radio : it.kind === "assignment" ? ClipboardCheck : it.kind === "exam" ? FileCheck2 : BookOpen;
                  return (
                    <div key={it.id} className="bg-white rounded-2xl border border-emerald-500/15 p-4 shadow-sm flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <div className="font-black text-sm text-slate-900">{it.title}</div>
                          {it.description && <p className="text-xs text-slate-600">{it.description}</p>}
                          <div className="text-[11px] text-slate-400 font-semibold">{it.created_by_name}</div>
                        </div>
                      </div>
                      {it.url && (
                        <Button asChild size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1 shrink-0">
                          <a href={it.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{ar("فتح", "Open")}</span>
                          </a>
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MULTI-STAGE EXAM RESULT APPROVALS */}
        {tab === "exams" && (
          <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-black text-slate-900">{ar("نتائج الاختبارات ومراحل الموافقة", "Exam Results & Approval Stages")}</h2>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {ar("تظهر نتيجة الطالب تلقائياً وتنتقل عبر مراحل الموافقة (1 ← 2 ← 3 اعتماد نهائي) حسب الصلاحية المحددة من الإدارة.", "Auto-graded results move through stages 1 → 2 → 3 based on assigned approval levels.")}
              </p>
            </div>
            {results.length === 0 ? (
              <div className="py-12 text-center text-slate-500 font-bold text-sm">
                {ar("لا توجد نتائج اختبارات مسجلة بعد داخل هذه المؤسسة", "No exam results recorded yet")}
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((r) => {
                  const canAct =
                    r.status === "pending" &&
                    canApproveResults &&
                    (isAdmin || me.exam_approval_level === r.current_level);
                  return (
                    <div key={r.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-sm text-slate-900">{r.exam_title}</span>
                          <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">
                            {r.score} / {r.max_score}
                          </Badge>
                          <Badge className={r.status === "approved" ? "bg-emerald-600 text-white text-[10px]" : r.status === "rejected" ? "bg-rose-100 text-rose-800 text-[10px]" : "bg-amber-100 text-amber-800 text-[10px]"}>
                            {r.status === "approved"
                              ? ar("معتمد نهائياً", "Finally Approved")
                              : r.status === "rejected"
                              ? ar("مرفوض", "Rejected")
                              : ar(`بانتظار موافقة المرحلة ${r.current_level} من ${r.max_level}`, `Pending Stage ${r.current_level}/${r.max_level}`)}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-600 font-semibold">{ar("الطالب:", "Student:")} {r.student_name}</div>
                      </div>
                      {canAct && (
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={() => handleResultDecision(r, true)} className="rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white text-xs font-black gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>{ar("موافقة", "Approve")}</span>
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleResultDecision(r, false)} className="rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50 text-xs font-bold gap-1">
                            <X className="w-3.5 h-3.5" />
                            <span>{ar("رفض", "Reject")}</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: APPROVED EXAM RESULTS */}
        {tab === "approved_results" && (
          <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">{ar("نتائج الاختبارات المعتمدة نهائياً", "Approved Exam Results")}</h2>
                <p className="text-xs text-slate-500 font-semibold">{ar("النتائج التي اجتازت جميع مراحل الموافقة داخل المؤسسة", "Results that passed all approval stages")}</p>
              </div>
            </div>
            {results.filter((r) => r.status === "approved").length === 0 ? (
              <div className="py-12 text-center text-slate-500 font-bold text-sm">
                {ar("لا توجد نتائج معتمدة نهائياً حتى الآن", "No finally approved results yet")}
              </div>
            ) : (
              <div className="space-y-3">
                {results.filter((r) => r.status === "approved").map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-sm text-slate-900">{r.exam_title}</span>
                        <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black">
                          {r.score} / {r.max_score}
                        </Badge>
                        <Badge className="bg-white text-emerald-700 border-emerald-300 text-[10px]">
                          {ar("معتمد نهائياً", "Approved")}
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-600 font-semibold">{ar("الطالب:", "Student:")} {r.student_name}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: DIGITAL LIBRARY (INSTITUTION ADMIN ONLY) */}
        {tab === "library" && isAdmin && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-sm">
                  <Library className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">{ar("مكتبة دار عبيد للنشر والتوزيع والطباعة", "UNIGATES & Dar Obeid Digital Library")}</h2>
                  <p className="text-xs text-slate-500 font-semibold">
                    {ar("اختر الكتب وعدد النسخ الرقمية المطلوبة، وبعد موافقة الأدمن على الدفع يمكنك تخصيصها للطلاب عند التسجيل.", "Select books & digital copy quantities; after admin approves payment, assign them to students.")}
                  </p>
                </div>
              </div>

              {catalogBooks.length === 0 ? (
                <div className="py-10 text-center text-slate-500 font-bold text-sm">
                  {ar("لم يقم مدير المنصة بإضافة كتب إلى المكتبة بعد", "No books published in the catalog yet")}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {catalogBooks.map((book) => {
                    const qty = Math.max(1, parseInt(orderQtyMap[book.id] || "1", 10) || 1);
                    const total = Number(book.price_per_copy) * qty;
                    return (
                      <div key={book.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                        <div className="flex items-start gap-3">
                          {book.cover_url ? (
                            <img src={book.cover_url} alt="" className="w-14 h-20 rounded-xl object-cover border shrink-0" />
                          ) : (
                            <div className="w-14 h-20 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shrink-0">
                              <Library className="w-6 h-6" />
                            </div>
                          )}
                          <div className="min-w-0 space-y-1">
                            <h3 className="text-sm font-black text-slate-900">{book.title}</h3>
                            {book.author && <p className="text-[11px] text-slate-500 font-semibold">{book.author}</p>}
                            {book.description && <p className="text-[11px] text-slate-600 line-clamp-2">{book.description}</p>}
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-xs font-black">
                              {book.price_per_copy} {book.currency} / {ar("نسخة", "copy")}
                            </Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold">{ar("عدد النسخ الرقمية", "Copies")}</Label>
                            <Input
                              type="number"
                              min="1"
                              value={orderQtyMap[book.id] || "1"}
                              onChange={(e) => setOrderQtyMap((prev) => ({ ...prev, [book.id]: e.target.value }))}
                              className="h-9 rounded-lg text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold">{ar("رقم إيصال الدفع", "Payment Ref")}</Label>
                            <Input
                              value={orderRefMap[book.id] || ""}
                              onChange={(e) => setOrderRefMap((prev) => ({ ...prev, [book.id]: e.target.value }))}
                              placeholder={ar("اختياري / رقم التحويل", "Transfer ref")}
                              className="h-9 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <Button
                          disabled={submittingOrderId === book.id}
                          onClick={() => handleOrderBook(book)}
                          className="w-full h-10 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white text-xs font-black gap-2"
                        >
                          {submittingOrderId === book.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
                          <span>{ar(`طلب ${qty} نسخة — الإجمالي: ${total} ${book.currency}`, `Order ${qty} copies (${total} ${book.currency})`)}</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Institution's Orders & Remaining Copies */}
            <div className="bg-white rounded-3xl border border-emerald-500/15 p-5 sm:p-6 shadow-sm space-y-3">
              <h3 className="text-sm sm:text-base font-black text-slate-900">{ar("رصيد وطلبات الكتب الرقمية الخاصة بمؤسستك", "Your Institution Book Orders & Balances")}</h3>
              {bookOrders.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">{ar("لم تطلب المؤسسة أي كتب رقمية بعد", "No book orders placed yet")}</p>
              ) : (
                <div className="space-y-2.5">
                  {bookOrders.map((o) => (
                    <div key={o.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-sm text-slate-900">{o.book_title}</span>
                          <Badge className={o.status === "approved" ? "bg-emerald-100 text-emerald-800 text-[10px]" : o.status === "rejected" ? "bg-rose-100 text-rose-800 text-[10px]" : "bg-amber-100 text-amber-800 text-[10px]"}>
                            {o.status === "approved" ? ar("مدفوع ومفعّل", "Approved") : o.status === "rejected" ? ar("مرفوض", "Rejected") : ar("بانتظار اعتماد الأدمن للدفع", "Pending Admin Approval")}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-600 font-semibold mt-0.5">
                          {o.quantity} {ar("نسخة", "copies")} · {o.total_price} {o.currency}
                          {o.status === "approved" ? ` · ${ar(`المتبقي للطلاب: ${o.quantity - o.used_copies}`, `Remaining: ${o.quantity - o.used_copies}`)}` : ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: INTERNAL CHAT & VIDEO CALLS */}
        {tab === "chat" && (() => {
          if (!hasChatParticipants) {
            return (
              <div className="bg-white rounded-3xl border border-emerald-500/15 shadow-sm p-8 sm:p-12 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-lg">
                  <Users className="w-8 h-8" />
                </div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  {ar("الشات والفيديو الداخلي غير متاح بعد", "Internal Chat & Video Not Active Yet")}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 font-semibold max-w-md mx-auto leading-relaxed">
                  {ar(
                    "لا تبدأ المحادثة أو مكالمات الفيديو إلا بعد إضافة عضو هيئة تدريس أو طالب واحد على الأقل إلى المؤسسة عبر رابط الدعوة.",
                    "Chat and video calls unlock once at least one faculty member or student has joined this institution."
                  )}
                </p>
                {isAdmin && (
                  <Button
                    type="button"
                    onClick={() => setTab("members")}
                    className="h-11 px-6 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white font-black text-xs sm:text-sm gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{ar("الانتقال لإضافة عضو أو طالب", "Add Member or Student")}</span>
                  </Button>
                )}
              </div>
            );
          }

          return (
            <div className="bg-white rounded-3xl border border-emerald-500/15 shadow-sm overflow-hidden flex flex-col h-[540px]">
              <div className="p-4 border-b border-emerald-500/15 flex items-center justify-between gap-3 bg-emerald-50/40">
                <div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900">{ar("الشات الداخلي للمؤسسة", "Internal Institution Chat")}</h2>
                  <p className="text-[11px] text-emerald-700 font-semibold">{ar("محادثة خاصة ومستقلة بأعضاء هذه المؤسسة فقط", "Private chat strictly for this institution's members")}</p>
                </div>
                <Button onClick={handleStartVideoCall} size="sm" className="rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white font-black text-xs gap-1.5 shadow-sm">
                  <Video className="w-4 h-4" />
                  <span>{ar("بدء مكالمة فيديو", "Start Video Call")}</span>
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm font-bold">
                    {ar("ابدأ أول محادثة مع أعضاء مؤسستك الآن", "Start the first conversation with your members")}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.sender_id === me.id;
                    return (
                      <div key={msg.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                        <span className="text-[10px] font-bold text-slate-500 mb-1 px-1">
                          {msg.sender_name} {msg.sender_title ? `· ${msg.sender_title}` : ""}
                        </span>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                          mine ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white" : "bg-white border border-slate-200 text-slate-800"
                        }`}>
                          <p className="font-medium leading-relaxed">{msg.body}</p>
                          {msg.kind === "video_call" && msg.room_url && (
                            <a
                              href={msg.room_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black ${
                                mine ? "bg-white text-emerald-700" : "bg-emerald-600 text-white"
                              }`}
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>{ar("انضمام لمكالمة الفيديو", "Join Video Call")}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="p-3 border-t border-emerald-500/15 bg-white flex items-center gap-2">
                <Input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={ar("اكتب رسالتك لأعضاء المؤسسة...", "Write a message to institution members...")}
                  className="h-11 rounded-xl flex-1"
                />
                <Button type="submit" disabled={sendingChat || !chatText.trim()} className="h-11 px-5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white font-black gap-1.5">
                  {sendingChat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rtl:rotate-180" />}
                  <span className="hidden sm:inline">{ar("إرسال", "Send")}</span>
                </Button>
              </form>
            </div>
          );
        })()}
      </main>
    </div>
  );
}
