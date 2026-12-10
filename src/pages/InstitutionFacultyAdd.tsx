import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useInstitutionIdentity } from "@/hooks/useInstitutionIdentity";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { InvitationCreatedDialog } from "@/components/InvitationCreatedDialog";
import {
  FacultyMemberForm,
  PERMISSION_ITEMS,
  ROLE_PERMISSION_PRESETS,
  isStrongPassword,
  parseNotesWithPermissions,
  type FacultyMemberFormData,
  type DepartmentOption,
} from "@/components/FacultyMemberForm";

const InstitutionFacultyAdd = () => {
  const { language, dir } = useLanguage();
  const isRtl = dir === "rtl";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const forcedRole = searchParams.get("role");
  const isStudent = forcedRole === "student";
  const { identity, loading: identityLoading } = useInstitutionIdentity();

  const [saving, setSaving] = useState(false);
  const [createdStudentId, setCreatedStudentId] = useState<string | null>(null);
  const [createdStudentEmail, setCreatedStudentEmail] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [createdInviteInfo, setCreatedInviteInfo] = useState<{
    code: string;
    inviteLink: string;
    role: string;
    customTitle: string;
    permissionsCount: number;
    departmentName?: string;
    institutionName?: string;
    fullName?: string;
  } | null>(null);
  const [postCreateTarget, setPostCreateTarget] = useState<{
    userId?: string;
    invitePayload?: {
      code: string;
      role: string;
      customTitle: string;
      departmentName?: string;
      institutionName?: string;
      fullName?: string;
      selectedDepts: string[];
    };
    fullName: string;
    title: string;
    role: string;
    isStudent: boolean;
    userNotes: string;
  } | null>(null);
  const [postPermissions, setPostPermissions] = useState<string[]>([]);
  const [savingPostPerms, setSavingPostPerms] = useState(false);

  const institutionId = identity?.institutionId ?? "";
  const institutionType: "college" | "institute" =
    identity?.institutionType === "institute" ? "institute" : "college";
  const subscriptionPlan = identity?.subscriptionPlan ?? "free";

  useEffect(() => {
    if (!identity?.institutionId) return;
    let isMounted = true;
    (async () => {
      try {
        const { data: depts, error } = await supabase
          .from("departments")
          .select("id, department_name, department_code")
          .eq("institution_id", identity.institutionId)
          .eq("status", "active");
        if (error) {
          console.warn("Fetch departments warning:", error.message);
        }
        if (depts && isMounted) {
          setDepartments(
            depts.map((d: any) => ({
              id: d?.id || "",
              department_name: d?.department_name || "",
              department_code: d?.department_code || "",
            }))
          );
        }
      } catch (err) {
        console.warn("Fetch departments failed:", err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [identity?.institutionId]);

  if (identityLoading || !identity) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3" dir={dir}>
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="text-xs font-bold text-muted-foreground">
          {isRtl ? "جاري التحميل..." : "Loading..."}
        </span>
      </div>
    );
  }

  const handleSubmit = async (data: FacultyMemberFormData) => {
    if (saving) return;
    setSaving(true);

    try {
      if (data.creationMethod === "invitation") {
        const rawCode = "UG-" + Array.from(crypto.getRandomValues(new Uint8Array(4)))
          .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
          .join("");

        const tableName = institutionType === "college" ? "college_invitations" : "institute_invitations";
        const idColumn = institutionType === "college" ? "college_id" : "institute_id";
        const assignedRole = isStudent ? "student" : (data.role || "lecturer");

        const { error: invErr } = await supabase.from(tableName as any).insert({
          [idColumn]: institutionId,
          invitation_code: rawCode,
          role: assignedRole,
          max_uses: 1,
          is_active: true,
        });

        if (invErr) {
          console.error("Failed to insert invitation:", invErr);
          throw new Error(isRtl ? "فشل إنشاء كود الدعوة في قاعدة البيانات" : "Failed to create invitation code");
        }

        const assignedTitle = data.customTitle || (isStudent ? (isRtl ? "طالب" : "Student") : data.role);
        const perms = data.permissions || [];
        const selectedDepts = isStudent ? (data.selectedDeptIds || []) : (data.selectedDepartmentIds || []);
        const primaryDeptObj = departments.find((d) => selectedDepts.includes(d.id));

        // Save metadata to cache so invite link automatically picks it up
        try {
          localStorage.setItem(`ug_invite_meta:${rawCode}`, JSON.stringify({
            code: rawCode,
            institutionId,
            institutionType,
            institutionName: identity?.collegeName || identity?.instituteName || "",
            role: assignedRole,
            customTitle: assignedTitle,
            permissions: perms,
            departmentIds: selectedDepts,
            fullName: data.fullName,
          }));
        } catch { /* ignore */ }

        setPostPermissions(perms);
        setPostCreateTarget({
          invitePayload: {
            code: rawCode,
            role: assignedRole,
            customTitle: assignedTitle,
            departmentName: primaryDeptObj?.department_name,
            institutionName: identity?.collegeName || identity?.instituteName || "",
            fullName: data.fullName,
            selectedDepts,
          },
          fullName: data.fullName || assignedTitle,
          title: assignedTitle,
          role: assignedRole,
          isStudent,
          userNotes: "",
        });

        toast({
          title: isRtl ? "تم إنشاء الحساب وكود الدعوة — حدد الصلاحيات الآن" : "Account & Invite Created — Assign Permissions",
          description: isRtl ? `كود الدعوة: ${rawCode} — اختر الصلاحيات الممنوحة لهذا الحساب` : `Code: ${rawCode} — choose permissions below`,
        });

        return;
      }

      const baseRow: any = {
        full_name: data.fullName,
        role: data.role,
        date_of_birth: data.dateOfBirth || null,
        photo_url: data.photoUrl || null,
        email: data.email || null,
        phone: data.phone || null,
        national_id: data.nationalId || null,
        gender: data.gender || null,
        address: data.address || null,
        qualification: data.qualification || null,
        specialization: data.specialization || null,
        hire_date: data.hireDate || null,
        notes: data.notes || null,
      };

      if (isStudent) {
        const selectedIds = data.selectedDeptIds || [];
        const codes = departments
          .filter((d) => selectedIds.includes(d.id))
          .map((d) => d.department_code)
          .filter(Boolean);
        const { data: resp, error: fnErr } = await supabase.functions.invoke(
          "create-student-account",
          {
            body: {
              full_name: baseRow.full_name,
              email: baseRow.email,
              phone: baseRow.phone,
              temporary_password: data.tempPassword,
              department_codes: codes,
              extra: {
                date_of_birth: baseRow.date_of_birth,
                photo_url: baseRow.photo_url,
                national_id: baseRow.national_id,
                gender: baseRow.gender,
                address: baseRow.address,
                qualification: baseRow.qualification,
                specialization: baseRow.specialization,
                notes: baseRow.notes,
              },
            },
          }
        );
        if (fnErr) {
          let realMsg = fnErr.message || "Failed to create student account";
          let realStep = "";
          try {
            const ctx: any = (fnErr as any).context;
            const bodyText = ctx?.body
              ? typeof ctx.body === "string"
                ? ctx.body
                : await new Response(ctx.body).text()
              : "";
            if (bodyText) {
              const parsed = JSON.parse(bodyText);
              if (parsed?.error) realMsg = parsed.error;
              if (parsed?.step) realStep = parsed.step;
            }
          } catch (e) {
            console.error("Parse edge error failed:", e);
          }
          throw new Error(
            realStep ? `[${realStep}] ${realMsg}` : realMsg
          );
        }
        if (resp && (resp as any).error)
          throw new Error((resp as any).error);
        const r = resp as any;
        const tempPin = data.tempPassword || r.password || "-";
        toast({
          title: isRtl
            ? `تم تسجيل الطالب بنجاح في ${r.joined} قسم`
            : `Student enrolled in ${r.joined} department(s)`,
          description: (
            isRtl
              ? `البريد: ${r.email}\nالرقم السري المؤقت: ${tempPin}\n(يجب على الطالب تغيير كلمة المرور عند أول تسجيل دخول)`
              : `Email: ${r.email}\nTemporary PIN: ${tempPin}\n(Student must change password upon first login)`
          ) +
            (r.missing?.length
              ? isRtl
                ? `\nأكواد غير صالحة: ${r.missing.join(", ")}`
                : `\nInvalid codes: ${r.missing.join(", ")}`
              : ""),
          duration: 10000,
        });
        setCreatedStudentId(r.user_id || null);
        setCreatedStudentEmail(r.email || null);
        if (subscriptionPlan === "free") {
          try {
            sessionStorage.setItem(
              "institution-dashboard-force-refresh",
              Date.now().toString()
            );
          } catch { /* ignore */ }
          navigate(`/institution/dashboard?tab=students`, { replace: true });
        }
      } else {
        const { data: resp, error: fnErr } = await supabase.functions.invoke(
          "create-faculty-account",
          {
            body: {
              full_name: baseRow.full_name,
              role: data.role,
              email: data.email
                ? String(data.email).trim().toLowerCase()
                : null,
              phone: data.phone,
              temporary_password: data.tempPassword,
              department_ids: data.selectedDepartmentIds || [],
              department_id: data.selectedDepartmentIds?.[0] || null,
              extra: {
                date_of_birth: baseRow.date_of_birth,
                photo_url: baseRow.photo_url,
                national_id: baseRow.national_id,
                gender: baseRow.gender,
                address: baseRow.address,
                qualification: baseRow.qualification,
                specialization: baseRow.specialization,
                hire_date: baseRow.hire_date,
                notes: baseRow.notes,
              },
            },
          }
        );

        if (fnErr) {
          let realMsg = fnErr.message || "Failed to create faculty account";
          let realStep = "";
          try {
            const ctx: any = (fnErr as any).context;
            const bodyText = ctx?.body
              ? typeof ctx.body === "string"
                ? ctx.body
                : await new Response(ctx.body).text()
              : "";
            if (bodyText) {
              const parsed = JSON.parse(bodyText);
              if (parsed?.error) realMsg = parsed.error;
              if (parsed?.step) realStep = parsed.step;
            }
          } catch (e) {
            console.error("Parse edge error failed:", e);
          }
          throw new Error(
            realStep ? `[${realStep}] ${realMsg}` : realMsg
          );
        }
        if (resp && (resp as any).error)
          throw new Error((resp as any).error);

        const r = resp as any;
        const assignedTitle = data.customTitle || (isStudent ? "طالب" : data.role);
        const permsCount = data.permissions?.length || 0;

        // Persist custom title and permissions to the created user's records
        if (r?.user_id) {
          try {
            await supabase
              .from("institution_faculty_members")
              .update({
                specific_role: assignedTitle,
                notes: data.notes,
              })
              .eq("user_id", r.user_id);

            await supabase
              .from("profiles")
              .update({
                full_name: baseRow.full_name,
              })
              .eq("user_id", r.user_id);
          } catch (postErr) {
            console.warn("Post-creation update skipped:", postErr);
          }
        }

        toast({
          title: isRtl
            ? `تم إنشاء حساب «${assignedTitle}» بنجاح — حدد الصلاحيات الآن`
            : `Account created for "${assignedTitle}" — Set Permissions`,
          description: isRtl
            ? `البريد: ${r.email} — اختر الصلاحيات الممنوحة لهذا الحساب`
            : `Email: ${r.email} — choose permissions below`,
          duration: 9000,
        });

        setPostPermissions(data.permissions || ROLE_PERMISSION_PRESETS[data.role] || []);
        setPostCreateTarget({
          userId: r?.user_id,
          fullName: baseRow.full_name || assignedTitle,
          title: assignedTitle,
          role: data.role,
          isStudent: false,
          userNotes: parseNotesWithPermissions(data.notes).userNotes,
        });
        return;
      }

      try {
        sessionStorage.setItem(
          "institution-dashboard-force-refresh",
          Date.now().toString()
        );
      } catch {
        /* ignore */
      }
      navigate(
        `/institution/dashboard?tab=${isStudent ? "students" : "faculty"}`,
        { replace: true }
      );
    } catch (err: any) {
      console.error("Save failed:", err);
      toast({
        title: isRtl ? "فشل الحفظ" : "Save failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const togglePostPermission = (permId: string) => {
    setPostPermissions((prev) =>
      prev.includes(permId) ? prev.filter((p) => p !== permId) : [...prev, permId]
    );
  };

  const handleSavePostPermissions = async () => {
    if (!postCreateTarget) return;
    setSavingPostPerms(true);
    try {
      if (postCreateTarget.invitePayload) {
        const inv = postCreateTarget.invitePayload;
        try {
          const existingRaw = localStorage.getItem(`ug_invite_meta:${inv.code}`);
          const parsed = existingRaw ? JSON.parse(existingRaw) : {};
          localStorage.setItem(
            `ug_invite_meta:${inv.code}`,
            JSON.stringify({ ...parsed, permissions: postPermissions })
          );
        } catch {
          /* ignore */
        }

        const updatedInviteUrl = `${window.location.origin}/invite?code=${inv.code}&title=${encodeURIComponent(inv.customTitle)}&perms=${postPermissions.join(",")}&dept=${inv.selectedDepts.join(",")}&name=${encodeURIComponent(inv.fullName || "")}`;

        setCreatedInviteInfo({
          code: inv.code,
          inviteLink: updatedInviteUrl,
          role: inv.role,
          customTitle: inv.customTitle,
          permissionsCount: postPermissions.length,
          departmentName: inv.departmentName,
          institutionName: inv.institutionName,
          fullName: inv.fullName,
        });
        setPostCreateTarget(null);
        toast({
          title: isRtl ? "تم اعتماد الصلاحيات وكود الدعوة" : "Permissions & Invite Code Saved",
          description: isRtl
            ? `تم تعيين (${postPermissions.length}) صلاحية لحساب «${postCreateTarget.title}»`
            : `Assigned ${postPermissions.length} permissions for "${postCreateTarget.title}"`,
        });
        return;
      }

      if (postCreateTarget.userId) {
        const structuredNotes = JSON.stringify({
          custom_title: postCreateTarget.title,
          permissions: postPermissions,
          user_notes: postCreateTarget.userNotes || "",
        });
        await supabase
          .from("institution_faculty_members")
          .update({
            specific_role: postCreateTarget.title,
            notes: structuredNotes,
          })
          .eq("user_id", postCreateTarget.userId);
      }

      try {
        sessionStorage.setItem(
          "institution-dashboard-force-refresh",
          Date.now().toString()
        );
      } catch {
        /* ignore */
      }

      toast({
        title: isRtl ? "تم حفظ الصلاحيات بنجاح" : "Permissions Saved Successfully",
        description: isRtl
          ? `تم تفعيل (${postPermissions.length}) صلاحية لحساب «${postCreateTarget.title}»`
          : `Enabled ${postPermissions.length} permissions for "${postCreateTarget.title}"`,
      });
      setPostCreateTarget(null);
      navigate(
        `/institution/dashboard?tab=${postCreateTarget.isStudent ? "students" : "faculty"}`,
        { replace: true }
      );
    } catch (err: any) {
      toast({
        title: isRtl ? "تعذر حفظ الصلاحيات" : "Failed to save permissions",
        description: err?.message || "",
        variant: "destructive",
      });
    } finally {
      setSavingPostPerms(false);
    }
  };

  return (
    <>
      <FacultyMemberForm
        mode="admin-add"
        isRtl={isRtl}
        dir={dir}
        saving={saving}
        onSubmit={handleSubmit}
        onCancel={() => navigate(-1)}
        isStudent={isStudent}
        departments={departments}
        institutionType={institutionType}
        paymentButton={
          isStudent && createdStudentId && subscriptionPlan !== "free" ? (
            <Button
              type="button"
              size="lg"
              className="bg-teal-500 hover:bg-teal-600 text-white font-extrabold text-base gap-2 shadow-xl shadow-teal-500/40"
              onClick={() => {
                const months = subscriptionPlan === "annual" ? 12 : 1;
                const params = new URLSearchParams({
                  studentIds: createdStudentId,
                  studentNames: "",
                  plan: subscriptionPlan,
                  months: String(months),
                  count: "1",
                });
                navigate(`/institution/payment?${params.toString()}`);
              }}
            >
              <CreditCard className="w-5 h-5 shrink-0" />
              <span>{isRtl ? "دفع الاشتراك" : "Pay Subscription"}</span>
            </Button>
          ) : undefined
        }
      />

      {postCreateTarget && (
        <Dialog
          open={Boolean(postCreateTarget)}
          onOpenChange={(open) => {
            if (!open && !savingPostPerms) {
              handleSavePostPermissions();
            }
          }}
        >
          <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto" dir={dir}>
            <DialogHeader className="text-start space-y-2">
              <DialogTitle className="flex items-center gap-2 text-lg font-black">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
                <span>
                  {isRtl
                    ? `تم إنشاء الحساب — حدد صلاحيات «${postCreateTarget.title}»`
                    : `Account Created — Set Permissions for "${postCreateTarget.title}"`}
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                {isRtl
                  ? `الحساب: ${postCreateTarget.fullName} (${postCreateTarget.title}). اختر الصلاحيات والصفحات التي ستظهر داخل حسابه:`
                  : `Account: ${postCreateTarget.fullName} (${postCreateTarget.title}). Select the permissions and workspace pages:`}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Quick presets */}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs font-bold rounded-xl"
                  onClick={() => setPostPermissions(ROLE_PERMISSION_PRESETS.doctor || [])}
                >
                  {isRtl ? "قالب عضو هيئة تدريس" : "Faculty Preset"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs font-bold rounded-xl"
                  onClick={() => setPostPermissions(ROLE_PERMISSION_PRESETS.dean || [])}
                >
                  {isRtl ? "قالب عميد / إدارة" : "Dean / Admin Preset"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs font-bold rounded-xl"
                  onClick={() => setPostPermissions(ROLE_PERMISSION_PRESETS.student || [])}
                >
                  {isRtl ? "قالب طالب" : "Student Preset"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs font-bold rounded-xl"
                  onClick={() => setPostPermissions(PERMISSION_ITEMS.map((p) => p.id))}
                >
                  {isRtl ? "تحديد الكل" : "Select All"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-xs font-bold rounded-xl"
                  onClick={() => setPostPermissions([])}
                >
                  {isRtl ? "إلغاء الكل" : "Clear All"}
                </Button>
              </div>

              {/* Faculty Permissions Group */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-primary uppercase tracking-wide">
                  {isRtl ? "صلاحيات عضو هيئة التدريس" : "Faculty Permissions"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERMISSION_ITEMS.filter((p) => p.scope === "faculty").map((perm) => {
                    const checked = postPermissions.includes(perm.id);
                    return (
                      <button
                        key={perm.id}
                        type="button"
                        onClick={() => togglePostPermission(perm.id)}
                        className={`p-3 rounded-2xl border text-start transition-all flex items-start gap-2.5 ${
                          checked
                            ? "border-primary bg-primary/10 text-foreground"
                            : "border-border/70 hover:border-primary/40 text-muted-foreground"
                        }`}
                      >
                        <div
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-foreground">
                            {isRtl ? perm.labelAr : perm.labelEn}
                          </div>
                          <div className="text-[11px] text-muted-foreground leading-snug">
                            {isRtl ? perm.descAr : perm.descEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Student Permissions Group */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-teal-600 dark:text-teal-400 uppercase tracking-wide">
                  {isRtl ? "صلاحيات الطالب" : "Student Permissions"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERMISSION_ITEMS.filter((p) => p.scope === "student").map((perm) => {
                    const checked = postPermissions.includes(perm.id);
                    return (
                      <button
                        key={perm.id}
                        type="button"
                        onClick={() => togglePostPermission(perm.id)}
                        className={`p-3 rounded-2xl border text-start transition-all flex items-start gap-2.5 ${
                          checked
                            ? "border-teal-500 bg-teal-500/10 text-foreground"
                            : "border-border/70 hover:border-teal-500/40 text-muted-foreground"
                        }`}
                      >
                        <div
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? "bg-teal-500 border-teal-500 text-white"
                              : "border-muted-foreground/40"
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-foreground">
                            {isRtl ? perm.labelAr : perm.labelEn}
                          </div>
                          <div className="text-[11px] text-muted-foreground leading-snug">
                            {isRtl ? perm.descAr : perm.descEn}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                size="lg"
                disabled={savingPostPerms}
                onClick={handleSavePostPermissions}
                className="w-full sm:w-auto rounded-2xl font-black gap-2"
              >
                {savingPostPerms ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>
                  {isRtl
                    ? `حفظ الصلاحيات (${postPermissions.length}) وإتمام الإنشاء`
                    : `Save Permissions (${postPermissions.length}) & Finish`}
                </span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {createdInviteInfo && (
        <InvitationCreatedDialog
          open={Boolean(createdInviteInfo)}
          onOpenChange={(open) => {
            if (!open) {
              setCreatedInviteInfo(null);
              navigate(`/institution/dashboard?tab=${isStudent ? "students" : "faculty"}`, { replace: true });
            }
          }}
          code={createdInviteInfo.code}
          inviteLink={createdInviteInfo.inviteLink}
          role={createdInviteInfo.role}
          customTitle={createdInviteInfo.customTitle}
          permissionsCount={createdInviteInfo.permissionsCount}
          departmentName={createdInviteInfo.departmentName}
          institutionName={createdInviteInfo.institutionName}
          fullName={createdInviteInfo.fullName}
          isRtl={isRtl}
        />
      )}
    </>
  );
};

export default InstitutionFacultyAdd;
