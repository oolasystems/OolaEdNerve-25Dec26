
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSubjectsScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Subjects",
        subtitle: "Subject codes, names, credits, and classifications",
        icon: "book-open",
        resourceKey: "subjects",
        fields: [
          { key: "code", label: "Code", type: "text", placeholder: "CS101" },
          { key: "name", label: "Name", type: "text", placeholder: "Introduction to Programming" },
          { key: "credits", label: "Credits", type: "text", placeholder: "3" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ code: "", name: "", credits: "", status: "active" }),
        list: () => academicApi.listSubjects(),
        create: (input) => academicApi.createSubject({
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          credits: input.credits !== "" && input.credits !== null && input.credits !== undefined ? Number(input.credits) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateSubject(id, {
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          credits: input.credits !== "" && input.credits !== null && input.credits !== undefined ? Number(input.credits) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteSubject(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.name ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Code: ${String(item.code ?? "")} · Credits: ${String(item.credits ?? "")}`,
          meta: (item) => item.status ? (
            <AppText variant="muted" style={{ color: colors.textMuted, fontSize: 11 }}>
              Status: {String(item.status)}
            </AppText>
          ) : null,
        },
      }}
    />
  );
}
