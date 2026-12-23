import React from "react";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import { AppText } from "@/components/ui/app-text";
import {
  Card,
  DetailRow,
  InfoBanner,
  Section,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDate,
  formatDateTime,
} from "@/modules/students/components/student-ui";
import { useServices } from "@/modules/students/hooks/use-services";
import { useAppColors } from "@/hooks/use-app-colors";
import { getApiErrorMessage } from "@/lib/api-error";

export default function NoticesScreen() {
  const colors = useAppColors();
  const { data, isLoading, isError, error, refetch, isRefetching } = useServices();

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading notices..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your notices.")}
          onRetry={refetch}
        />
      );
    }

    const notices = [...data.notices].sort((a, b) => b.starts_on.localeCompare(a.starts_on));

    return (
      <>
        <InfoBanner title="Official notices">
          Timetable changes, examinations, holidays and institutional announcements appear here. Service requests are managed on the Service Requests screen.
        </InfoBanner>

        <Section title="Notices">
          {notices.length === 0 ? (
            <StudentEmpty
              icon="calendar-days"
              title="No notices"
              message="There are no scheduled notices for your academic session right now."
            />
          ) : (
            notices.map((notice) => (
              <Card key={notice.id} style={{ marginTop: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                  <AppText style={{ color: colors.text, flex: 1, fontSize: 15, fontWeight: "800" }}>
                    {notice.title}
                  </AppText>
                  <AppText style={{ color: colors.text, fontSize: 11, fontWeight: "700" }}>
                    {formatDate(notice.starts_on)}
                  </AppText>
                </View>
                {notice.description ? (
                  <AppText style={{ color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 6 }}>
                    {notice.description}
                  </AppText>
                ) : null}
                <View style={{ marginTop: 8, gap: 2 }}>
                  <DetailRow label="Type" value={notice.event_type || "Notice"} />
                  <DetailRow label="Starts" value={formatDateTime(notice.starts_on)} />
                  {notice.ends_on ? <DetailRow label="Ends" value={formatDate(notice.ends_on)} /> : null}
                  <DetailRow label="Status" value={notice.status} />
                </View>
              </Card>
            ))
          )}
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Notices"
      subtitle="Timetable changes, exams and institutional announcements"
      icon="calendar-days"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}