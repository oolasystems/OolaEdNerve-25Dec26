
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicCalendarScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Academic Calendar",
        subtitle: "Academic activities, holidays, and important dates",
        icon: "calendar-clock",
        resourceKey: "calendar",
        fields: [
          { key: "title", label: "Title", type: "text", placeholder: "Midterm exams" },
          { key: "date", label: "Date", type: "text", placeholder: "YYYY-MM-DD" },
          { key: "type", label: "Type", type: "text", placeholder: "exam" },
          { key: "description", label: "Description", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ title: "", date: "", type: "", description: "", status: "active" }),
        list: () => academicApi.listAcademicCalendar(),
        create: (input) => academicApi.createAcademicCalendar({
          title: String(input.title ?? ""),
          date: String(input.date ?? ""),
          type: String(input.type ?? ""),
          description: input.description ? String(input.description) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateAcademicCalendar(id, {
          title: String(input.title ?? ""),
          date: String(input.date ?? ""),
          type: String(input.type ?? ""),
          description: input.description ? String(input.description) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteAcademicCalendar(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.title ?? "")}
            </AppText>
          ),
          subtitle: (item) => `${String(item.date ?? "")} · ${String(item.type ?? "")}`,
          meta: (item) => item.description ? (
            <AppText variant="muted" style={{ color: colors.textMuted, fontSize: 11 }}>
              {String(item.description)}
            </AppText>
          ) : null,
        },
      }}
    />
  );
}
