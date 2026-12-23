
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function SubjectRegistrationsScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Subject Registration",
        subtitle: "Student subject registrations and adjustments",
        icon: "clipboard-list",
        resourceKey: "subject-registrations",
        list: () => academicApi.listSubjectRegistrations(),
        create: (input) => academicApi.createSubjectRegistration(input),
        update: (id, input) => academicApi.updateSubjectRegistration(id, input),
        remove: (id) => academicApi.deleteSubjectRegistration(id),
        statusField: "status",
      }}
    />
  );
}
