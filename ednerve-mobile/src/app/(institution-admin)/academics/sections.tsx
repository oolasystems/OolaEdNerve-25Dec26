
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSectionsScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Sections & Batches",
        subtitle: "Student batches, sections, and groups",
        icon: "layout-grid",
        resourceKey: "sections",
        fields: [
          { key: "name", label: "Name", type: "text", placeholder: "Section A" },
          { key: "code", label: "Code", type: "text", placeholder: "A" },
          { key: "session_id", label: "Session ID", type: "text", placeholder: "Optional" },
          { key: "programme_id", label: "Programme ID", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ name: "", code: "", session_id: "", programme_id: "", status: "active" }),
        list: () => academicApi.listAcademicSections(),
        create: (input) => academicApi.createAcademicSection({
          name: String(input.name ?? ""),
          code: input.code ? String(input.code) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          programme_id: input.programme_id !== "" && input.programme_id !== null && input.programme_id !== undefined ? Number(input.programme_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateAcademicSection(id, {
          name: String(input.name ?? ""),
          code: input.code ? String(input.code) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          programme_id: input.programme_id !== "" && input.programme_id !== null && input.programme_id !== undefined ? Number(input.programme_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteAcademicSection(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.name ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Code: ${String(item.code ?? "")} · Session: ${String(item.session_id ?? "")} · Programme: ${String(item.programme_id ?? "")}`,
          meta: (item) => null,
        },
      }}
    />
  );
}
