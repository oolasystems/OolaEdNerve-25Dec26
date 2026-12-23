import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";

import StudentPage from "@/modules/students/components/student-page";
import { AppButton } from "@/components/ui/app-button";
import { useAppColors } from "@/hooks/use-app-colors";
import {
  Card,
  DetailRow,
  InfoBanner,
  Section,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDate,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";

export default function ExaminationsScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showHallTicket, setShowHallTicket] = useState(false);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.examinations,
    queryFn: studentApi.getExaminations,
  });

  const selected = data?.find((exam) => exam.id === expandedId) ?? null;
  const {
    data: hallTicket,
    isLoading: isLoadingHallTicket,
    isError: isHallTicketError,
    error: hallTicketError,
  } = useQuery({
    queryKey: queryKeys.student.hallTicket(selected?.id ?? 0),
    queryFn: () => studentApi.getHallTicket(selected!.id),
    enabled: Boolean(selected && showHallTicket && selected.hall_ticket_available),
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading examinations..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your examinations.")}
          onRetry={refetch}
        />
      );
    }

    if (data.length === 0) {
      return (
        <StudentEmpty
          icon="award"
          title="No examinations scheduled"
          message="Published examination schedules and results will appear here."
        />
      );
    }

    return (
      <>
        <Section title="Examination schedule and results">
          {data.map((exam) => {
            const expanded = expandedId === exam.id;
            return (
              <View key={exam.id} style={{ marginTop: 10 }}>
                <Pressable
                  onPress={() => {
                    setExpandedId(expanded ? null : exam.id);
                    setShowHallTicket(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${exam.title}${expanded ? " collapse details" : " show details"}`}
                >
                  <Card>
                    <DetailRow label="Exam" value={exam.title} />
                    <DetailRow label="Type / status" value={`${exam.kind ?? "—"} · ${exam.status}`} />
                    <DetailRow label="Session" value={exam.academic_session?.name ?? "—"} />
                    <DetailRow label="Subjects" value={`${exam.subjects.length}`} />
                    {exam.result ? (
                      <DetailRow
                        label="Result"
                        value={`${exam.result.total_obtained} / ${exam.result.total_max} (${exam.result.percentage}%) · ${exam.result.grade ?? "—"}`}
                      />
                    ) : null}
                    {exam.eligibility_blocked ? (
                      <DetailRow label="Hall ticket" value="Withheld — eligibility review required" />
                    ) : exam.hall_ticket_available ? (
                      <DetailRow label="Hall ticket" value="Available" />
                    ) : (
                      <DetailRow label="Hall ticket" value="Not available yet" />
                    )}
                  </Card>
                </Pressable>

                {expanded ? (
                  <Card style={{ marginTop: 8 }}>
                    <DetailRow label="Instructions" value={exam.instructions ?? "Follow the examination office instructions."} />
                    {exam.subjects.length === 0 ? (
                      <DetailRow label="Subjects" value="No subjects listed" />
                    ) : (
                      exam.subjects.map((subject) => (
                        <DetailRow
                          key={subject.id}
                          label={`${subject.code ?? "Subject"}`}
                          value={`${subject.name ?? "—"} · ${formatDate(subject.date)} · ${subject.start_time ?? "—"}–${subject.end_time ?? "—"} · ${subject.venue ?? "Venue TBD"}`}
                        />
                      ))
                    )}
                    {exam.result ? (
                      <DetailRow
                        label="Result details"
                        value={`${exam.result.total_obtained} / ${exam.result.total_max} (${exam.result.percentage}%) · Grade ${exam.result.grade ?? "—"} · ${exam.result.result_status}`}
                      />
                    ) : null}
                    {exam.result ? (
                      <AppButton
                        title="Request revaluation"
                        variant="small"
                        onPress={() => (router.push as (path: string) => void)(`/student/revaluations/${exam.id}`)}
                        style={{ marginTop: 10 }}
                      />
                    ) : null}
                    {exam.eligibility_blocked ? (
                      <InfoBanner title="Eligibility review" tone="warning">
                        Your hall ticket is withheld due to an examination eligibility review. Please contact the examination office.
                      </InfoBanner>
                    ) : null}
                    {exam.hall_ticket_available ? (
                      <AppButton
                        title={showHallTicket ? "Hide hall ticket" : "View hall ticket"}
                        onPress={() => setShowHallTicket((value) => !value)}
                        style={{ marginTop: 10, backgroundColor: colors.primary }}
                      />
                    ) : null}
                    {showHallTicket && selected ? (
                      <View style={{ marginTop: 10 }}>
                        {isLoadingHallTicket ? (
                          <StudentLoading label="Loading hall ticket..." />
                        ) : isHallTicketError || !hallTicket ? (
                          <StudentError
                            message={getApiErrorMessage(
                              hallTicketError,
                              "The hall ticket is not available for this examination.",
                            )}
                          />
                        ) : (
                          <View>
                            <DetailRow label="Institution" value={`${hallTicket.institution.name} (${hallTicket.institution.code})`} />
                            <DetailRow label="Hall ticket number" value={hallTicket.hall_ticket_number} />
                            <DetailRow label="Exam" value={hallTicket.exam.title} />
                            {hallTicket.exam.subjects.map((subject) => (
                              <DetailRow
                                key={subject.id}
                                label={`${subject.code ?? "Subject"}`}
                                value={`${subject.name ?? "—"} · ${formatDate(subject.date)} · ${subject.start_time ?? "—"}–${subject.end_time ?? "—"} · ${subject.venue ?? "Venue TBD"}`}
                              />
                            ))}
                          </View>
                        )}
                      </View>
                    ) : null}
                  </Card>
                ) : null}
              </View>
            );
          })}
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Examinations"
      subtitle="Examination schedule, results and hall tickets"
      icon="award"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}