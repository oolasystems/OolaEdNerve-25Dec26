import React from "react";
import StudentServiceScreen from "@/components/student/student-service-screen";

export default function Screen() {
  return <StudentServiceScreen
    title="Fees & Payments"
    subtitle="Student fee account"
    icon="wallet"
    description="Review fee-related information, payment instructions and receipts made available by your institution."
    actions={[]}
  />;
}
