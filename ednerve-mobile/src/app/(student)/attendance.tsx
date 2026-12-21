import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Attendance"
    subtitle="Your attendance record"
    icon="clipboard-check"
    description="Review attendance information published by your institution and follow up on subject-wise attendance."
    actions={[{"label": "Academic timetable", "route": "/timetable", "icon": "calendar-clock"}]}
  />;
}
