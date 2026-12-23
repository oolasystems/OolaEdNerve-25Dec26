
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSyllabiScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Curriculum & Syllabus",
        subtitle: "Curriculum structures and semester subject mappings",
        icon: "file-text",
        resourceKey: "syllabi",
        list: () => academicApi.listSyllabi(),
        create: (input) => academicApi.createSyllabus(input),
        remove: (id) => academicApi.deleteSyllabus(id),
        statusField: "status",
      }}
    />
  );
}
