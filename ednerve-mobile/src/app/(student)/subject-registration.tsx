import React from "react";
import { useQuery } from "@tanstack/react-query";

import StudentPage from "@/modules/students/components/student-page";
import {
  Card,
  DetailRow,
  Section,
  StatusBadge,
  StudentEmpty,
  StudentError,
  StudentLoading,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";

export default function SubjectRegistrationScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.academic,
    queryFn: studentApi.getAcademic,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading subject registrations..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your subject registrations.")}
          onRetry={refetch}
        />
      );
    }

    const { registrations } = data;
    const totalCredits = registrations.reduce(
      (sum, item) => sum + Number(item.programme_subject?.subject?.credits || 0),
      0,
    );
    const sessions = Array.from(new Set(registrations.map((item) => item.academic_session?.code ?? "Unknown"))).sort();

    return (
      <>
        <Section title="Registration summary">
          <Card>
            <DetailRow label="Registered subjects" value={`${registrations.length}`} />
            <DetailRow label="Total credits" value={`${totalCredits}`} />
            <DetailRow label="Sessions" value={sessions.join(", ") || "—"} />
          </Card>
        </Section>

        <Section title="Registered subjects">
          {registrations.length === 0 ? (
            <StudentEmpty
              icon="list-checks"
              title="No subject registrations"
              message="Your registered subjects and elective selections will appear here after the institution publishes the registration."
            />
          ) : (
            registrations.map((registration) => {
              const subject = registration.programme_subject?.subject;
              return (
                <Card key={registration.id} style={{ marginTop: 8 }}>
                  <DetailRow
                    label="Subject"
                    value={subject ? `${subject.code} · ${subject.name}` : "Subject"}
                  />
                  <DetailRow label="Session" value={registration.academic_session?.name ?? "—"} />
                  <DetailRow label="Elective group" value={registration.elective_group?.name ?? "—"} />
                  <DetailRow label="Credits" value={subject ? `${subject.credits}` : "—"} />
                  <DetailRow label="Status" value={<StatusBadge status={registration.status} />} />
                </Card>
              );
            })
          )}
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Subject Registration"
      subtitle="Review your registered subjects and elective selections"
      icon="list-checks"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}