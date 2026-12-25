import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  visitingFacultyService,
  type VisitingFacultyAttendance,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
  Badge,
  Input,
} from "@/shared/ui";

export function VisitingFacultyAttendancePage() {
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | null>(null);

  const appointmentsQuery = useQuery({
    queryKey: ["visiting-faculty-appointments"],
    queryFn: () => visitingFacultyService.listAppointments(),
  });

  const query = useQuery({
    queryKey: ["visiting-faculty-attendance", selectedAppointmentId],
    queryFn: () =>
      selectedAppointmentId
        ? visitingFacultyService.listAttendance(selectedAppointmentId)
        : Promise.resolve([] as VisitingFacultyAttendance[]),
    enabled: !!selectedAppointmentId,
  });

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Input
            placeholder="Select appointment ID…"
            value={selectedAppointmentId ?? ""}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              setSelectedAppointmentId(e.target.value === "" ? null : parsed);
            }}
          />
          <Button variant="outline">Filter</Button>
        </div>
      </div>

      {appointmentsQuery.isLoading ? (
        <p>Loading appointments…</p>
      ) : appointmentsQuery.isError ? (
        <p>Unable to load appointments.</p>
      ) : (
        <Card className="vf-card">
          <h2>Select Appointment</h2>
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Person</th>
                  <th>Department</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(appointmentsQuery.data?.appointments ?? []).map((apt) => (
                  <tr key={apt.id}>
                    <td>{apt.id}</td>
                    <td>{apt.external_person?.name || "—"}</td>
                    <td>{apt.department}</td>
                    <td>
                      <Badge tone={apt.status === "approved" ? "success" : "warning"}>{apt.status}</Badge>
                    </td>
                  </tr>
                ))}
                {(appointmentsQuery.data?.appointments?.length ?? 0) === 0 && (
                  <tr><td colSpan={4}>No appointments found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="vf-card mt-4">
        <h2>Attendance Records</h2>
        {!selectedAppointmentId ? (
          <p>Select an appointment to view attendance records.</p>
        ) : query.isLoading ? (
          <p>Loading attendance…</p>
        ) : query.isError ? (
          <p>Unable to load attendance records.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Allocation</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Hours</th>
                  <th>Scheduled</th>
                  <th>Students</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((att) => (
                  <tr key={att.id}>
                    <td>{att.subject_allocation_id ?? "—"}</td>
                    <td>{att.attendance_date ?? "—"}</td>
                    <td>{att.lecture_type}</td>
                    <td>{att.hours_conducted}</td>
                    <td>{att.hours_scheduled}</td>
                    <td>{att.student_count}</td>
                    <td>
                      <Badge tone={att.status === "present" ? "success" : att.status === "absent" ? "danger" : "warning"}>
                        {att.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="vf-row-actions">
                        <Button variant="outline" size="sm" onClick={() => console.log("Edit", att.id)}>Edit</Button>
                        <Button variant="outline" tone="danger" size="sm" onClick={() => console.log("Remove", att.id)}>Remove</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data ?? []).length === 0 && (
                  <tr><td colSpan={8}>No attendance records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
