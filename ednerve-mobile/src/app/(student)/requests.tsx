import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Grievances & Requests"
    subtitle="Student service requests"
    icon="message-square"
    description="Submit and track requests through the student services workflow."
    actions={[]}
  />;
}
