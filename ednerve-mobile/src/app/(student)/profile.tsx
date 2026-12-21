import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="My Profile"
    subtitle="Your student identity"
    icon="user-round"
    description="Review your personal and contact information maintained by your institution."
    actions={[]}
  />;
}
