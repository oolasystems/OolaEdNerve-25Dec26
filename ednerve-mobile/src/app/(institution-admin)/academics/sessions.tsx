
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSessionsScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Academic Sessions",
        subtitle: "Academic years, sessions, and semesters",
        icon: "calendar-days",
        resourceKey: "academic-sessions",
        list: () => academicApi.listAcademicSessions(),
        create: (input) => academicApi.createAcademicSession(input),
        update: (id, input) => academicApi.updateAcademicSession(id, input),
        remove: (id) => academicApi.deleteAcademicSession(id),
        toggleStatus: (id, status) => academicApi.activateAcademicSession(id),
        statusField: "status",
      }}
    />
  );
}
