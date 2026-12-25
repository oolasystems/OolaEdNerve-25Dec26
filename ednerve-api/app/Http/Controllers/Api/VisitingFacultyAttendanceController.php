<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VisitingFacultyAppointment;
use App\Services\VisitingFacultyService;
use App\Services\AuditService;
use Illuminate\Http\Request;

class VisitingFacultyAttendanceController extends Controller
{
    public function __construct(protected VisitingFacultyService $vfService, protected AuditService $audit) {}

    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    public function list(Request $request, int $appointmentId)
    {
        $this->verifyAppointmentAccess($request, $appointmentId);
        $iid = $this->institution($request);
        return response()->json(['attendance' => \App\Models\VisitingFacultyAttendance::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->orderBy('attendance_date', 'desc')->get()]);
    }

    public function store(Request $request, int $appointmentId)
    {
        $this->verifyAppointmentAccess($request, $appointmentId);
        $iid = $this->institution($request);
        $data = $request->validate([
            'subject_allocation_id' => 'sometimes|nullable|exists:visiting_faculty_subject_allocations,id',
            'attendance_date' => 'required|date',
            'lecture_type' => 'sometimes|string|max:40',
            'hours_conducted' => 'sometimes|integer|min:0|max:12',
            'hours_scheduled' => 'sometimes|integer|min:0|max:12',
            'student_count' => 'sometimes|integer|min:0',
            'status' => 'sometimes|string|max:40',
            'leave_type' => 'sometimes|nullable|string|max:40',
            'remarks' => 'sometimes|nullable|string',
        ]);
        $attendance = \App\Models\VisitingFacultyAttendance::create(array_merge($data, [
            'institution_id' => $iid,
            'appointment_id' => $appointmentId,
        ]));
        app(AuditService::class)->record($request, 'visiting_faculty.attendance.created', 'visiting_faculty_attendance', $attendance, null, ['attendance_date' => $attendance->attendance_date, 'status' => $attendance->status], 'Attendance recorded.', $iid);
        return response()->json(['attendance' => $attendance], 201);
    }

    public function update(Request $request, int $appointmentId, int $attendanceId)
    {
        $iid = $this->institution($request);
        $attendance = \App\Models\VisitingFacultyAttendance::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->findOrFail($attendanceId);
        $data = $request->validate([
            'hours_conducted' => 'sometimes|integer|min:0|max:12',
            'status' => 'sometimes|string|max:40',
            'leave_type' => 'sometimes|nullable|string|max:40',
            'remarks' => 'sometimes|nullable|string',
        ]);
        $attendance->update($data);
        app(AuditService::class)->record($request, 'visiting_faculty.attendance.updated', 'visiting_faculty_attendance', $attendance, null, $data, 'Attendance updated.', $iid);
        return response()->json(['attendance' => $attendance->fresh()]);
    }

    public function destroy(Request $request, int $appointmentId, int $attendanceId)
    {
        $iid = $this->institution($request);
        $attendance = \App\Models\VisitingFacultyAttendance::where('institution_id', $iid)
            ->where('appointment_id', $appointmentId)->findOrFail($attendanceId);
        $attendance->delete();
        return response()->json(['message' => 'Attendance record deleted.']);
    }

    private function verifyAppointmentAccess(Request $request, int $appointmentId): void
    {
        $iid = $this->institution($request);
        \App\Models\VisitingFacultyAppointment::where('institution_id', $iid)->findOrFail($appointmentId);
    }
}
