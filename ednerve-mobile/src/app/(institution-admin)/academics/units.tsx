
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicUnitsScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Academic Units",
        subtitle: "Departments, centres, offices, and divisions",
        icon: "layout-grid",
        resourceKey: "academic-units",
        list: () => academicApi.listAcademicUnits(),
        create: (input) => academicApi.createAcademicUnit(input),
        update: (id, input) => academicApi.updateAcademicUnit(id, input),
        remove: (id) => academicApi.deleteAcademicUnit(id),
        statusField: "status",
      }}
    />
  );
}
