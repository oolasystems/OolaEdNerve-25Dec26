
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicUnitsScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Academic Units",
        subtitle: "Departments, centres, offices, and divisions",
        icon: "layout-grid",
        resourceKey: "units",
        fields: [
          { key: "code", label: "Code", type: "text", placeholder: "CSE" },
          { key: "name", label: "Name", type: "text", placeholder: "Department of Computer Science" },
          { key: "unit_type", label: "Type", type: "select", options: [
            { label: "Department", value: "department" },
            { label: "School", value: "school" },
            { label: "Centre", value: "centre" },
            { label: "Office", value: "office" },
            { label: "Division", value: "division" },
          ]},
          { key: "faculty_id", label: "Faculty ID", type: "text", placeholder: "Optional" },
          { key: "school_id", label: "School ID", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ code: "", name: "", unit_type: "department", faculty_id: "", school_id: "", status: "active" }),
        list: () => academicApi.listAcademicUnits(),
        create: (input) => academicApi.createAcademicUnit({
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          unit_type: String(input.unit_type ?? "department") as "department" | "school" | "centre" | "office" | "division",
          faculty_id: input.faculty_id !== "" && input.faculty_id !== null && input.faculty_id !== undefined ? Number(input.faculty_id) : null,
          school_id: input.school_id !== "" && input.school_id !== null && input.school_id !== undefined ? Number(input.school_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateAcademicUnit(id, {
          code: String(input.code ?? ""),
          name: String(input.name ?? ""),
          unit_type: String(input.unit_type ?? "department") as "department" | "school" | "centre" | "office" | "division",
          faculty_id: input.faculty_id !== "" && input.faculty_id !== null && input.faculty_id !== undefined ? Number(input.faculty_id) : null,
          school_id: input.school_id !== "" && input.school_id !== null && input.school_id !== undefined ? Number(input.school_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteAcademicUnit(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.name ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Code: ${String(item.code ?? "")} · Type: ${String(item.unit_type ?? "")}`,
          meta: (item) => (
            <>
              {item.faculty_id ? (
                <AppText variant="muted" style={{ color: colors.textMuted, fontSize: 11 }}>
                  Faculty ID: {String(item.faculty_id)}
                </AppText>
              ) : null}
              {item.school_id ? (
                <AppText variant="muted" style={{ color: colors.textMuted, fontSize: 11 }}>
                  School ID: {String(item.school_id)}
                </AppText>
              ) : null}
            </>
          ),
        },
      }}
    />
  );
}
