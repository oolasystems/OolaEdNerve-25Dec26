import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Notices & Announcements"
    subtitle="Institution updates"
    icon="bell"
    description="Read official notices and announcements published for students."
    actions={[]}
  />;
}
