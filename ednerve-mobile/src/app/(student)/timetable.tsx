import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Class Timetable"
    subtitle="Your scheduled classes"
    icon="calendar-clock"
    description="Review your scheduled classes and academic activities."
    actions={[]}
  />;
}
