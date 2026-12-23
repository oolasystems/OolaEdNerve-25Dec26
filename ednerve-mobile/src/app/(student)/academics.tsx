import React from "react";
import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import {
  Card,
  DetailRow,
  InfoBanner,
  Section,
  StatusBadge,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDate,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";

export default function AcademicsScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.academic,
    queryFn: studentApi.getAcademic,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading academics..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your academic record.")}
          onRetry={refetch}
        />
      );
    }

    const { student, curriculum, registrations, learning_plan } = data;
    const semesters = Array.from(new Set(curriculum.map((item) => item.semester))).sort(
      (a, b) => a - b,
    );

    return (
      <>
        {student.enrollment_status !== "current" ? (
          <InfoBanner title="Enrolment pending" tone="warning">
            Your account is active for first-year fee payment. Academic services will be enabled after
            enrolment is confirmed by the institution.
          </InfoBanner>
        ) : null}

        <Section title="Programme overview">
          <Card>
            <DetailRow label="Programme" value={student.programme?.name ?? "Not assigned"} />
            <DetailRow label="Code / level" value={[student.programme?.code, student.programme?.level].filter(Boolean).join(" · ") || "—"} />
            <DetailRow label="Academic session" value={student.academic_session?.name ?? "Not assigned"} />
            <DetailRow label="Section" value={student.academic_section?.name ?? student.academic_section?.code ?? "Not assigned"} />
            <DetailRow label="Registration number" value={student.registration_number ?? "—"} />
            <DetailRow label="Application number" value={student.application_number ?? "—"} />
            <DetailRow label="Enrolment status" value={<StatusBadge status={student.enrollment_status} />} />
            <DetailRow label="Admitted on" value={formatDate(student.admitted_on)} />
          </Card>
        </Section>

        <Section title="Curriculum">
          {curriculum.length === 0 ? (
            <StudentEmpty
              icon="book-open"
              title="No curriculum published"
              message="Your programme curriculum will appear here once the institution publishes it for your session."
            />
          ) : (
            semesters.map((semester) => (
              <View key={semester} style={{ marginTop: 12 }}>
                <DetailRow label={`Semester ${semester}`} value={`${curriculum.filter((item) => item.semester === semester).length} subjects`} />
                {curriculum
                  .filter((item) => item.semester === semester)
                  .map((item) => (
                    <Card key={item.subject_id} style={{ marginTop: 8 }}>
                      <DetailRow label="Subject" value={`${item.code} · ${item.name}`} />
                      <DetailRow label="Credits / type" value={`${item.credits} · ${item.subject_type ?? "—"}`} />
                      <DetailRow label="Requirement" value={item.requirement_type ?? "—"} />
                    </Card>
                  ))}
              </View>
            ))
          )}
        </Section>

        <Section title="Subject registrations">
          {registrations.length === 0 ? (
            <StudentEmpty
              icon="list-checks"
              title="No registrations yet"
              message="Your registered subjects for the current session will appear here."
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
                  <DetailRow
                    label="Session"
                    value={registration.academic_session?.name ?? "—"}
                  />
                  <DetailRow label="Credits" value={subject ? `${subject.credits}` : "—"} />
                  <DetailRow label="Status" value={<StatusBadge status={registration.status} />} />
                </Card>
              );
            })
          )}
        </Section>

        <Section title="Learning plan">
          {learning_plan.length === 0 ? (
            <StudentEmpty
              icon="calendar-clock"
              title="No learning plan entries"
              message="Planned lessons and topics from your department will appear here."
            />
          ) : (
            learning_plan.map((entry) => (
              <Card key={entry.id} style={{ marginTop: 8 }}>
                <DetailRow
                  label="Lesson"
                  value={`${entry.subject?.code ?? "Subject"} · ${entry.topic ?? "No topic listed"}`}
                />
                <DetailRow label="Faculty" value={entry.faculty?.name ?? "—"} />
                <DetailRow label="Unit" value={entry.unit_number != null ? `Unit ${entry.unit_number}` : "—"} />
                <DetailRow label="Dates" value={`${formatDate(entry.planned_date)} → ${formatDate(entry.taught_date)}`} />
                <DetailRow label="Status" value={<StatusBadge status={entry.status} />} />
              </Card>
            ))
          )}
        </Section>

        </>
    );
  })();

  return (
    <StudentPage
      title="Academics"
      subtitle="Programme, curriculum and subject registration"
      icon="graduation-cap"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}