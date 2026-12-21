import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Certificates & Documents"
    subtitle="Your academic documents"
    icon="file-badge"
    description="Access available certificates and student documents, and review the status of service requests."
    actions={[{"label": "Service requests", "route": "/requests", "icon": "message-square"}]}
  />;
}
