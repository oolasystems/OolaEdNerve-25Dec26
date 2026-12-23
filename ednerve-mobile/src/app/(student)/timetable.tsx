import React from "react";
import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import {
  Card,
  DetailRow,
  Section,
  StudentEmpty,
  StudentError,
  StudentLoading,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";

const DAY_LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TimetableScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.timetable,
    queryFn: studentApi.getTimetable,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading timetable..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your class timetable.")}
          onRetry={refetch}
        />
      );
    }

    const entries = data.timetable;
    if (entries.length === 0) {
      return (
        <StudentEmpty
          icon="calendar-clock"
          title="No timetable available"
          message={data.message || "Your academic section has not been assigned, or no timetable has been published for your semester yet."}
        />
      );
    }

    return (
      <>
        <Section title="Weekly schedule">
          {DAY_LABELS.map((label, index) => {
            const dayEntries = entries
              .filter((entry) => entry.day_of_week === index + 1)
              .sort((a, b) => a.period_no - b.period_no);
            if (dayEntries.length === 0) return null;
            return (
              <View key={label} style={{ marginTop: 14 }}>
                <DetailRow label={label} value={`${dayEntries.length} period${dayEntries.length === 1 ? "" : "s"}`} />
                {dayEntries.map((entry) => (
                  <Card key={entry.id} style={{ marginTop: 8 }}>
                    <DetailRow
                      label="Time"
                      value={`${entry.start_time ?? "—"} – ${entry.end_time ?? "—"} · Period ${entry.period_no}`}
                    />
                    <DetailRow
                      label="Subject"
                      value={entry.subject ? `${entry.subject.code} · ${entry.subject.name}` : "—"}
                    />
                    <DetailRow label="Faculty" value={entry.faculty?.name ?? "—"} />
                    <DetailRow label="Room" value={entry.room ?? "—"} />
                  </Card>
                ))}
              </View>
            );
          })}
        </Section>

        </>
    );
  })();

  return (
    <StudentPage
      title="Timetable"
      subtitle="Your weekly class schedule"
      icon="calendar-clock"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}