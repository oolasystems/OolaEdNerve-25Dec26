
import React from "react";

import { Slot } from "expo-router";

import { ApplicantAuthProvider } from "@/contexts/applicant-auth-context";

export default function ApplicantLayout() {
  return (
    <ApplicantAuthProvider>
      <Slot />
    </ApplicantAuthProvider>
  );
}
