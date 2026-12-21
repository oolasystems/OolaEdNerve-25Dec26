import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Academic Calendar"
    subtitle="Important academic dates"
    icon="calendar-days"
    description="View academic sessions, holidays, examinations and institutional events."
    actions={[]}
  />;
}
