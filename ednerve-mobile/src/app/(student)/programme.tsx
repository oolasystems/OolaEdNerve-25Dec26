import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="My Programme & Curriculum"
    subtitle="Programme details"
    icon="book-open"
    description="Review your enrolled programme and curriculum information."
    actions={[{"label": "Subject registration", "route": "/subject-registration", "icon": "book-open-check"}]}
  />;
}
