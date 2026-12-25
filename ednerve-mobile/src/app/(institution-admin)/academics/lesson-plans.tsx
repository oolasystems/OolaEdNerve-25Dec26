
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function LessonPlansScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Lesson Plans",
        subtitle: "Teaching plans and syllabus coverage tracking",
        icon: "file-text",
        resourceKey: "lesson-plans",
        fields: [
          { key: "subject_id", label: "Subject ID", type: "text", placeholder: "Optional" },
          { key: "session_id", label: "Session ID", type: "text", placeholder: "Optional" },
          { key: "title", label: "Title", type: "text", placeholder: "Lesson plan title" },
          { key: "content", label: "Content", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Draft", value: "draft" },
            { label: "Published", value: "published" },
            { label: "Archived", value: "archived" },
          ]},
        ],
        emptyItem: () => ({ subject_id: "", session_id: "", title: "", content: "", status: "draft" }),
        list: () => academicApi.listLessonPlans(),
        create: (input) => academicApi.createLessonPlan({
          subject_id: input.subject_id !== "" && input.subject_id !== null && input.subject_id !== undefined ? Number(input.subject_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          title: String(input.title ?? ""),
          content: input.content ? String(input.content) : null,
          status: String(input.status ?? "draft") as "draft" | "published" | "archived",
        }),
        update: (id, input) => academicApi.updateLessonPlan(id, {
          subject_id: input.subject_id !== "" && input.subject_id !== null && input.subject_id !== undefined ? Number(input.subject_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          title: String(input.title ?? ""),
          content: input.content ? String(input.content) : null,
          status: String(input.status ?? "draft") as "draft" | "published" | "archived",
        }),
        remove: (id) => academicApi.deleteLessonPlan(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.title ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Subject: ${String(item.subject_id ?? "")} · Session: ${String(item.session_id ?? "")}`,
          meta: (item) => null,
        },
      }}
    />
  );
}
