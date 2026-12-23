
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSubjectsScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Subjects",
        subtitle: "Subject codes, names, credits, and classifications",
        icon: "book-open",
        resourceKey: "subjects",
        list: () => academicApi.listSubjects(),
        create: (input) => academicApi.createSubject(input),
        update: (id, input) => academicApi.updateSubject(id, input),
        remove: (id) => academicApi.deleteSubject(id),
        statusField: "status",
      }}
    />
  );
}
