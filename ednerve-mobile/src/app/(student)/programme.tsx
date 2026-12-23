import React from "react";
import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import {
  Card,
  DetailRow,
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

export default function ProgrammeScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.academic,
    queryFn: studentApi.getAcademic,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading programme..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your programme.")}
          onRetry={refetch}
        />
      );
    }

    const { student, curriculum, registrations, learning_plan } = data;
    const totalCredits = curriculum.reduce((sum, item) => sum + Number(item.credits || 0), 0);
    const registeredCredits = registrations.reduce(
      (sum, item) => sum + Number(item.programme_subject?.subject?.credits || 0),
      0,
    );

    return (
      <>
        <Section title="Programme details">
          <Card>
            <DetailRow label="Programme" value={student.programme?.name ?? "Not assigned"} />
            <DetailRow label="Code" value={student.programme?.code ?? "—"} />
            <DetailRow label="Level" value={student.programme?.level ?? "—"} />
            <DetailRow label="Duration" value={student.programme?.duration_semesters != null ? `${student.programme.duration_semesters} semesters` : "—"} />
            <DetailRow label="Academic session" value={student.academic_session?.name ?? "Not assigned"} />
            <DetailRow label="Section" value={student.academic_section?.name ?? student.academic_section?.code ?? "Not assigned"} />
            <DetailRow label="Enrolment" value={<StatusBadge status={student.enrollment_status} />} />
          </Card>
        </Section>

        <Section title="Progress snapshot">
          <Card>
            <DetailRow label="Curriculum subjects" value={`${curriculum.length}`} />
            <DetailRow label="Curriculum credits" value={`${totalCredits}`} />
            <DetailRow label="Registered subjects" value={`${registrations.length}`} />
            <DetailRow label="Registered credits" value={`${registeredCredits}`} />
            <DetailRow label="Learning plan entries" value={`${learning_plan.length}`} />
          </Card>
        </Section>

        <Section title="Curriculum by semester">
          {curriculum.length === 0 ? (
            <StudentEmpty
              icon="book-open"
              title="No curriculum published"
              message="The programme curriculum will appear here once the institution publishes it."
            />
          ) : (
            Array.from(new Set(curriculum.map((item) => item.semester)))
              .sort((a, b) => a - b)
              .map((semester) => (
                <View key={semester}>
                  <DetailRow label={`Semester ${semester}`} value={`${curriculum.filter((item) => item.semester === semester).length} subjects`} />
                  {curriculum
                    .filter((item) => item.semester === semester)
                    .map((item) => (
                      <Card key={item.subject_id} style={{ marginTop: 8 }}>
                        <DetailRow label="Subject" value={`${item.code} · ${item.name}`} />
                        <DetailRow label="Credits" value={`${item.credits}`} />
                        <DetailRow label="Type" value={item.subject_type ?? "—"} />
                        <DetailRow label="Requirement" value={item.requirement_type ?? "—"} />
                      </Card>
                    ))}
                </View>
              ))
          )}
        </Section>

        <Section title="Learning plan">
          {learning_plan.length === 0 ? (
            <StudentEmpty
              icon="calendar-clock"
              title="No learning plan entries"
              message="Planned lessons from your department will appear here."
            />
          ) : (
            learning_plan.map((entry) => (
              <Card key={entry.id} style={{ marginTop: 8 }}>
                <DetailRow label="Lesson" value={`${entry.subject?.code ?? "Subject"} · ${entry.topic ?? "No topic listed"}`} />
                <DetailRow label="Faculty" value={entry.faculty?.name ?? "—"} />
                <DetailRow label="Planned" value={formatDate(entry.planned_date)} />
                <DetailRow label="Taught" value={formatDate(entry.taught_date)} />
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
      title="Programme"
      subtitle="Your programme, curriculum and academic progress"
      icon="university"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}