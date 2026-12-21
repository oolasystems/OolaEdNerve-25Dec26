import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Subject Registration"
    subtitle="Registered subjects"
    icon="book-open-check"
    description="Review your subject registrations and course selections."
    actions={[]}
  />;
}
