
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSessionsScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Academic Sessions",
        subtitle: "Academic years, sessions, and semesters",
        icon: "calendar-days",
        resourceKey: "sessions",
        fields: [
          { key: "name", label: "Name", type: "text", placeholder: "2026-2027" },
          { key: "code", label: "Code", type: "text", placeholder: "2026-2027" },
          { key: "start_date", label: "Start Date", type: "text", placeholder: "YYYY-MM-DD" },
          { key: "end_date", label: "End Date", type: "text", placeholder: "YYYY-MM-DD" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
            { label: "Upcoming", value: "upcoming" },
            { label: "Completed", value: "completed" },
          ]},
          { key: "is_current", label: "Current", type: "select", options: [
            { label: "Yes", value: "true" },
            { label: "No", value: "false" },
          ]},
        ],
        emptyItem: () => ({ name: "", code: "", start_date: "", end_date: "", status: "active", is_current: "false" }),
        list: () => academicApi.listAcademicSessions(),
        create: (input) => academicApi.createAcademicSession({
          name: String(input.name ?? ""),
          code: String(input.code ?? ""),
          start_date: String(input.start_date ?? ""),
          end_date: String(input.end_date ?? ""),
          status: String(input.status ?? "active") as "active" | "inactive" | "upcoming" | "completed",
          is_current: String(input.is_current ?? "false") === "true",
        }),
        update: (id, input) => academicApi.updateAcademicSession(id, {
          name: String(input.name ?? ""),
          code: String(input.code ?? ""),
          start_date: String(input.start_date ?? ""),
          end_date: String(input.end_date ?? ""),
          status: String(input.status ?? "active") as "active" | "inactive" | "upcoming" | "completed",
          is_current: String(input.is_current ?? "false") === "true",
        }),
        remove: (id) => academicApi.deleteAcademicSession(id),
        toggleStatus: (id, status) => status === "active" ? academicApi.activateAcademicSession(id) : academicApi.updateAcademicSession(id, { status: "inactive" as const }),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.name ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Code: ${String(item.code ?? "")} · ${String(item.start_date ?? "")} to ${String(item.end_date ?? "")}`,
          meta: (item) => item.is_current ? (
            <AppText variant="muted" style={{ color: colors.success, fontSize: 11 }}>
              Current session
            </AppText>
          ) : null,
        },
      }}
    />
  );
}
