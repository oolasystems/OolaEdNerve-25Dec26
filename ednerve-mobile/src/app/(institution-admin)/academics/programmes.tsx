
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicProgrammesScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Programmes",
        subtitle: "Degree programmes, duration, structure, and eligibility",
        icon: "graduation-cap",
        resourceKey: "programmes",
        fields: [
          { key: "code", label: "Code", type: "text", placeholder: "CSE" },
          { key: "name", label: "Name", type: "text", placeholder: "Computer Science" },
          { key: "duration_years", label: "Duration (Years)", type: "text", placeholder: "4" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ code: "", name: "", duration_years: "", status: "active" }),
        list: () => academicApi.listProgrammes(),
        create: (input) => academicApi.createProgramme({
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          duration_years: input.duration_years !== "" && input.duration_years !== null && input.duration_years !== undefined ? Number(input.duration_years) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateProgramme(id, {
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          duration_years: input.duration_years !== "" && input.duration_years !== null && input.duration_years !== undefined ? Number(input.duration_years) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteProgramme(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.name ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Code: ${String(item.code ?? "")} · ${String(item.duration_years ?? "")} years`,
          meta: (item) => null,
        },
      }}
    />
  );
}
