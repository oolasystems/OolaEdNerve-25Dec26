
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function LessonPlansScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Lesson Plans",
        subtitle: "Teaching plans and syllabus coverage tracking",
        icon: "file-text",
        resourceKey: "lesson-plans",
        list: () => academicApi.listLessonPlans(),
        create: (input) => academicApi.createLessonPlan(input),
        update: (id, input) => academicApi.updateLessonPlan(id, input),
        remove: (id) => academicApi.deleteLessonPlan(id),
        statusField: "status",
      }}
    />
  );
}
