
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicElectiveGroupsScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Elective Groups",
        subtitle: "Elective subject groups and selection rules",
        icon: "list-checks",
        resourceKey: "elective-groups",
        fields: [
          { key: "code", label: "Code", type: "text", placeholder: "ELEC-01" },
          { key: "name", label: "Name", type: "text", placeholder: "Technology Electives" },
          { key: "programme_id", label: "Programme ID", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ code: "", name: "", programme_id: "", status: "active" }),
        list: () => academicApi.listElectiveGroups(),
        create: (input) => academicApi.createElectiveGroup({
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          programme_id: input.programme_id !== "" && input.programme_id !== null && input.programme_id !== undefined ? Number(input.programme_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateElectiveGroup(id, {
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          programme_id: input.programme_id !== "" && input.programme_id !== null && input.programme_id !== undefined ? Number(input.programme_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteElectiveGroup(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.name ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Code: ${String(item.code ?? "")}`,
          meta: (item) => item.programme_id ? (
            <AppText variant="muted" style={{ color: colors.textMuted, fontSize: 11 }}>
              Programme ID: {String(item.programme_id)}
            </AppText>
          ) : null,
        },
      }}
    />
  );
}
