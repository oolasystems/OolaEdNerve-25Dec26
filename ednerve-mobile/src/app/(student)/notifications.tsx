import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Notification Centre"
    subtitle="Your personal notifications"
    icon="bell"
    description="Review notifications related to your academic and student services."
    actions={[{"label": "Notification preferences", "route": "/notifications/preferences", "icon": "sliders-horizontal"}]}
  />;
}
