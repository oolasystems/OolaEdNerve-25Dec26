
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function FacultyWorkloadScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Teaching & Workload",
        subtitle: "Faculty assignments and teaching responsibilities",
        icon: "briefcase",
        resourceKey: "faculty-workload",
        list: () => academicApi.listFacultyWorkload(),
        create: (input) => academicApi.createFacultyWorkload(input),
        update: (id, input) => academicApi.updateFacultyWorkload(id, input),
        remove: (id) => academicApi.deleteFacultyWorkload(id),
        statusField: "status",
      }}
    />
  );
}
