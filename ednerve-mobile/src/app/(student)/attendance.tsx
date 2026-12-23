import React from "react";
import { useQuery } from "@tanstack/react-query";

import StudentPage from "@/modules/students/components/student-page";
import {
  Card,
  DetailRow,
  ProgressBar,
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

export default function AttendanceScreen() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.attendance,
    queryFn: studentApi.getAttendance,
  });

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading attendance..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your attendance.")}
          onRetry={refetch}
        />
      );
    }

    const { summary, overall, history, leave_applications: leaveApplications } = data;

    return (
      <>
        <Section title="Overall attendance">
          <Card>
            <DetailRow label="Present / attended" value={`${overall.present} of ${overall.total}`} />
            <DetailRow label="Attendance percentage" value={`${overall.percentage}%`} />
            <ProgressBar value={overall.percentage} />
          </Card>
        </Section>

        <Section title="Attendance by subject">
          {summary.length === 0 ? (
            <StudentEmpty
              icon="clipboard-check"
              title="No attendance records yet"
              message="Attendance will appear here once classes are marked."
            />
          ) : (
            summary.map((item) => (
              <Card key={item.subject_id} style={{ marginTop: 8 }}>
                <DetailRow label="Subject" value={`${item.code} · ${item.name}`} />
                <DetailRow label="Present / total" value={`${item.present} / ${item.total}`} />
                <DetailRow label="Absent / late" value={`${item.absent} / ${item.late}`} />
                <DetailRow label="Percentage" value={`${item.percentage}%`} />
                <ProgressBar value={item.percentage} />
              </Card>
            ))
          )}
        </Section>

        <Section title="Recent attendance">
          {history.length === 0 ? (
            <StudentEmpty
              icon="calendar-check"
              title="No attendance history"
              message="Marked class sessions will appear here with their date and status."
            />
          ) : (
            <>
              {history.slice(0, 50).map((entry) => (
                <Card key={entry.id} style={{ marginTop: 8 }}>
                  <DetailRow label="Date" value={formatDate(entry.date)} />
                  <DetailRow label="Subject" value={`${entry.code} · ${entry.name}`} />
                  <DetailRow label="Status" value={<StatusBadge status={entry.status} />} />
                  {entry.remarks ? <DetailRow label="Remarks" value={entry.remarks} /> : null}
                </Card>
              ))}
              {history.length > 50 ? (
                <Card style={{ marginTop: 8 }}>
                  <DetailRow label="Showing" value={`Latest 50 of ${history.length} records`} />
                </Card>
              ) : null}
            </>
          )}
        </Section>

        <Section title="Leave applications">
          {leaveApplications.length === 0 ? (
            <StudentEmpty
              icon="calendar-off"
              title="No leave applications"
              message="Leave applications you submit will appear here with their review status."
            />
          ) : (
            leaveApplications.map((leave) => (
              <Card key={leave.id} style={{ marginTop: 8 }}>
                <DetailRow label="Request" value={leave.request_number} />
                <DetailRow label="Type" value={leave.leave_type} />
                <DetailRow label="Dates" value={`${formatDate(leave.from_date)} → ${formatDate(leave.to_date)}`} />
                <DetailRow label="Status" value={<StatusBadge status={leave.status} />} />
                <DetailRow label="Reason" value={leave.reason} />
                {leave.review_remarks ? <DetailRow label="Review remarks" value={leave.review_remarks} /> : null}
              </Card>
            ))
          )}
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Attendance"
      subtitle="Your attendance summary, history and leave requests"
      icon="clipboard-check"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}