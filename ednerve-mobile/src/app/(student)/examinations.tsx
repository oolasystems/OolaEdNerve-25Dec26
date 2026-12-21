import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Examinations & Results"
    subtitle="Examination information and published results"
    icon="clipboard-list"
    description="Access examination schedules, hall-ticket information and results when released by your institution."
    actions={[]}
  />;
}
