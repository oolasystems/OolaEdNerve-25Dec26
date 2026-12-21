import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Academics"
    subtitle="Programme, curriculum and subject registration"
    icon="graduation-cap"
    description="Review your programme information, registered subjects and academic progress."
    actions={[{"label": "Academic calendar", "route": "/calendar", "icon": "calendar-days"}, {"label": "Class timetable", "route": "/timetable", "icon": "calendar-clock"}]}
  />;
}
