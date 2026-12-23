
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSectionsScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Sections & Batches",
        subtitle: "Student batches, sections, and groups",
        icon: "layout-grid",
        resourceKey: "academic-sections",
        list: () => academicApi.listAcademicSections(),
        create: (input) => academicApi.createAcademicSection(input),
        update: (id, input) => academicApi.updateAcademicSection(id, input),
        remove: (id) => academicApi.deleteAcademicSection(id),
        statusField: "status",
      }}
    />
  );
}
