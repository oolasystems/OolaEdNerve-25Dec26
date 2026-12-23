
import React from "react";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicElectiveGroupsScreen() {
  return (
    <AcademicResourceScreen
      config={{
        title: "Elective Groups",
        subtitle: "Elective subject groups and selection rules",
        icon: "list-checks",
        resourceKey: "elective-groups",
        list: () => academicApi.listElectiveGroups(),
        create: (input) => academicApi.createElectiveGroup(input),
        update: (id, input) => academicApi.updateElectiveGroup(id, input),
        remove: (id) => academicApi.deleteElectiveGroup(id),
        statusField: "status",
      }}
    />
  );
}
