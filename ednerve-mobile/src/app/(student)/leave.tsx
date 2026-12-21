import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Apply for Leave"
    subtitle="Leave applications"
    icon="calendar-days"
    description="Review and track leave applications submitted through your institution."
    actions={[]}
  />;
}
