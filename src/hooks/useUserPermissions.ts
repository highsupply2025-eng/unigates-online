import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { parseNotesWithPermissions, ROLE_PERMISSION_PRESETS } from "@/components/FacultyMemberForm";

export interface UserPermissionsState {
  loading: boolean;
  permissions: string[];
  hasExplicitPermissions: boolean;
  customTitle: string | null;
  institutionType: "college" | "institute" | null;
  institutionId: string | null;
  hasPermission: (permId: string) => boolean;
  hasAnyPermission: (permIds: string[]) => boolean;
  refresh: () => Promise<void>;
}

const LEGACY_STUDENT_DEFAULTS = [
  "access_lectures",
  "attend_live",
  "submit_assignments",
  "take_quizzes",
  "download_materials",
  "view_results",
  "view_schedules",
  "student_presence",
];

export function useUserPermissions(userType: "faculty" | "student" = "faculty"): UserPermissionsState {
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState<string[]>(
    userType === "student" ? LEGACY_STUDENT_DEFAULTS : ROLE_PERMISSION_PRESETS.lecturer
  );
  const [hasExplicitPermissions, setHasExplicitPermissions] = useState(false);
  const [customTitle, setCustomTitle] = useState<string | null>(null);
  const [institutionType, setInstitutionType] = useState<"college" | "institute" | null>(null);
  const [institutionId, setInstitutionId] = useState<string | null>(null);

  const loadPermissions = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: ifm } = await supabase
        .from("institution_faculty_members")
        .select("specific_role, notes, institution_type, institution_id")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (ifm) {
        const parsed = parseNotesWithPermissions(ifm.notes);
        if (ifm.institution_type === "college" || ifm.institution_type === "institute") {
          setInstitutionType(ifm.institution_type);
        }
        if (ifm.institution_id) {
          setInstitutionId(ifm.institution_id);
        }

        const resolvedTitle = parsed.customTitle || ifm.specific_role || null;
        setCustomTitle(resolvedTitle);

        if (Array.isArray(parsed.permissions)) {
          setPermissions(parsed.permissions);
          setHasExplicitPermissions(true);
        } else {
          setHasExplicitPermissions(false);
          const roleKey = (ifm.specific_role || "").toLowerCase();
          if (userType === "student") {
            setPermissions(LEGACY_STUDENT_DEFAULTS);
          } else {
            setPermissions(ROLE_PERMISSION_PRESETS[roleKey] || ROLE_PERMISSION_PRESETS.lecturer);
          }
        }
      } else {
        setHasExplicitPermissions(false);
        setPermissions(
          userType === "student" ? LEGACY_STUDENT_DEFAULTS : ROLE_PERMISSION_PRESETS.lecturer
        );
      }
    } catch (err) {
      console.warn("useUserPermissions fallback:", err);
    } finally {
      setLoading(false);
    }
  }, [userType]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  const hasPermission = useCallback(
    (permId: string) => {
      if (permissions.includes(permId)) return true;
      // Backward compatibility for legacy "submit_exams"
      if ((permId === "submit_assignments" || permId === "take_quizzes") && permissions.includes("submit_exams")) {
        return true;
      }
      return false;
    },
    [permissions]
  );

  const hasAnyPermission = useCallback(
    (permIds: string[]) => permIds.some((id) => hasPermission(id)),
    [hasPermission]
  );

  return {
    loading,
    permissions,
    hasExplicitPermissions,
    customTitle,
    institutionType,
    institutionId,
    hasPermission,
    hasAnyPermission,
    refresh: loadPermissions,
  };
}
