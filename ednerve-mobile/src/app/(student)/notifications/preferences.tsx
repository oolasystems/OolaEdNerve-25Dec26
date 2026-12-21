import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Notification Preferences"
    subtitle="Manage notification settings"
    icon="sliders-horizontal"
    description="Manage available notification preferences for your student account."
    actions={[]}
  />;
}
