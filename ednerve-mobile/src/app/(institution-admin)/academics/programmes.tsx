
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicProgrammesScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Programmes",
        subtitle: "Degree programmes, duration, structure, and eligibility",
        icon: "graduation-cap",
        resourceKey: "programmes",
        list: () => academicApi.listProgrammes(),
        create: (input) => academicApi.createProgramme(input),
        update: (id, input) => academicApi.updateProgramme(id, input),
        remove: (id) => academicApi.deleteProgramme(id),
        statusField: "status",
      }}
    />
  );
}
