
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicCalendarScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Academic Calendar",
        subtitle: "Academic activities, holidays, and important dates",
        icon: "calendar-clock",
        resourceKey: "academic-calendar",
        list: () => academicApi.listAcademicCalendar(),
        create: (input) => academicApi.createAcademicCalendar(input),
        update: (id, input) => academicApi.updateAcademicCalendar(id, input),
        remove: (id) => academicApi.deleteAcademicCalendar(id),
        statusField: "status",
      }}
    />
  );
}
