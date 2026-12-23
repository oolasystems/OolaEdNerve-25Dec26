import React from "react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import {
  Card,
  DetailRow,
  Section,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDate,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";

export default function CalendarScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.calendar,
    queryFn: studentApi.getCalendar,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading academic calendar..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load the academic calendar.")}
          onRetry={refetch}
        />
      );
    }

    if (data.length === 0) {
      return (
        <StudentEmpty
          icon="calendar"
          title="No calendar events"
          message="Published exams, holidays and academic events will appear here."
        />
      );
    }

    const months = Array.from(new Set(data.map((event) => dayjs(event.starts_on).format("YYYY-MM")))).sort();
    const labelForMonth = (month: string) => dayjs(`${month}-01`).format("MMMM YYYY");

    return (
      <>
        <Section title="Upcoming and published events">
          {months.map((month) => (
            <View key={month} style={{ marginTop: 14 }}>
              <DetailRow label={labelForMonth(month)} value={`${data.filter((event) => dayjs(event.starts_on).format("YYYY-MM") === month).length} event${data.filter((event) => dayjs(event.starts_on).format("YYYY-MM") === month).length === 1 ? "" : "s"}`} />
              {data
                .filter((event) => dayjs(event.starts_on).format("YYYY-MM") === month)
                .map((event) => (
                  <Card key={event.id} style={{ marginTop: 8 }}>
                    <DetailRow label="Date" value={`${dayjs(event.starts_on).format("ddd, DD MMM YYYY")}${event.ends_on ? ` → ${dayjs(event.ends_on).format("DD MMM YYYY")}` : ""}`} />
                    <DetailRow label="Title" value={event.title} />
                    <DetailRow label="Type" value={event.event_type ?? "—"} />
                    <DetailRow label="Session" value={event.academic_session?.name ?? "All sessions"} />
                    {event.description ? <DetailRow label="Details" value={event.description} /> : null}
                  </Card>
                ))}
            </View>
          ))}
        </Section>

        <Section title="Event dates">
          <Card>
            <DetailRow label="First event" value={formatDate(data[0]?.starts_on)} />
            <DetailRow label="Latest event" value={formatDate(data[data.length - 1]?.starts_on)} />
          </Card>
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Academic Calendar"
      subtitle="Exams, holidays and important academic dates"
      icon="calendar-days"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}