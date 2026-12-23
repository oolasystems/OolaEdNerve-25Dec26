import api from "@/config/api";

/* ======================================================
   STUDENT API TYPES
   Shapes mirror the Laravel StudentPortal / StudentLeave /
   Notification controllers. Optional fields reflect relations
   that may be absent for pre-enrolment or inactive records.
   ====================================================== */

export type StudentUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  profile_photo: string | null;
};

export type StudentProgramme = {
  id: number;
  code: string;
  name: string;
  level: string | null;
  duration_semesters: number | null;
};

export type StudentAcademicSession = {
  id: number;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
};

export type StudentAcademicSection = {
  id: number;
  code: string;
  name: string;
  semester: number;
  academic_session_id: number;
  programme_id: number;
};

export type StudentProfile = {
  id: number;
  institution_id: number;
  user_id: number;
  application_number: string | null;
  registration_number: string | null;
  programme_id: number | null;
  academic_session_id: number | null;
  academic_section_id: number | null;
  enrollment_status: string;
  admitted_on: string | null;
  left_on: string | null;
  father_name: string | null;
  mother_name: string | null;
  dob: string | null;
  gender: string | null;
  nationality: string | null;
  category: string | null;
  guardian_name: string | null;
  guardian_relation: string | null;
  guardian_phone: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  pin_code: string | null;
  remarks: string | null;
  user: StudentUser;
  programme: StudentProgramme | null;
  academic_session: StudentAcademicSession | null;
  academic_section: StudentAcademicSection | null;
};

export type UpdateProfileInput = {
  phone?: string | null;
  guardian_name?: string | null;
  guardian_relation?: string | null;
  guardian_phone?: string | null;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
};

export type CurriculumSubject = {
  id: number;
  semester: number;
  requirement_type: string | null;
  entry_type: string | null;
  curriculum_code: string | null;
  credit_override: number | null;
  subject_id: number;
  code: string;
  name: string;
  credits: number;
  subject_type: string | null;
};

export type RegisteredSubject = {
  id: number;
  academic_session: { id: number; code: string; name: string } | null;
  programme_subject: {
    id: number;
    subject: { id: number; code: string; name: string; credits: number; subject_type: string | null } | null;
  } | null;
  elective_group: { id: number; code: string; name: string } | null;
  status?: string | null;
  created_at?: string;
};

export type LearningPlanEntry = {
  id: number;
  subject: { id: number; code: string; name: string } | null;
  faculty: { id: number; name: string } | null;
  unit_number: number | null;
  topic: string | null;
  planned_date: string | null;
  taught_date: string | null;
  status: string;
  remarks: string | null;
};

export type AcademicResponse = {
  student: StudentProfile;
  curriculum: CurriculumSubject[];
  registrations: RegisteredSubject[];
  learning_plan: LearningPlanEntry[];
};

export type CalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  event_type: string | null;
  starts_on: string;
  ends_on: string | null;
  status: string;
  academic_session: { id: number; code: string; name: string } | null;
};

export type TimetableEntry = {
  id: number;
  day_of_week: number;
  period_no: number;
  start_time: string | null;
  end_time: string | null;
  room: string | null;
  status: string;
  subject: { id: number; code: string; name: string; credits: number; subject_type: string | null } | null;
  faculty: { id: number; name: string } | null;
};

export type TimetableResponse = {
  timetable: TimetableEntry[];
  message?: string;
};

export type AttendanceSummary = {
  subject_id: number;
  code: string;
  name: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  percentage: number;
};

export type AttendanceHistoryRow = {
  id: number;
  status: string;
  remarks: string | null;
  date: string;
  subject_id: number;
  code: string;
  name: string;
};

export type LeaveApplication = {
  id: number;
  institution_id: number;
  student_profile_id: number;
  request_number: string;
  leave_type: string;
  from_date: string;
  to_date: string;
  reason: string;
  supporting_document_disk: string | null;
  supporting_document_path: string | null;
  status: string;
  reviewed_by: number | null;
  reviewed_at: string | null;
  review_remarks: string | null;
  created_at: string;
  updated_at: string;
};

export type AttendanceResponse = {
  summary: AttendanceSummary[];
  overall: { present: number; total: number; percentage: number };
  history: AttendanceHistoryRow[];
  leave_applications: LeaveApplication[];
};

export type ExamSubject = {
  id: number;
  code: string | null;
  name: string | null;
  date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
};

export type ExamResult = {
  total_obtained: number;
  total_max: number;
  percentage: number;
  grade: string | null;
  result_status: string;
};

export type Examination = {
  id: number;
  title: string;
  kind: string | null;
  status: string;
  instructions: string | null;
  academic_session: { id: number; code: string; name: string } | null;
  subjects: ExamSubject[];
  hall_ticket_available: boolean;
  eligibility_blocked: boolean;
  result: ExamResult | null;
};

export type HallTicket = {
  institution: { name: string; code: string };
  exam: Examination;
  student: StudentProfile;
  hall_ticket_number: string;
};

export type Revaluation = {
  id: number;
  examination_id: number;
  examination_title: string;
  subject_id: number;
  subject_code: string | null;
  subject_name: string;
  reason: string;
  status: string;
  created_at: string;
  processed_at: string | null;
};

export type RevaluationRequestInput = {
  examination_id: number;
  subject_id: number;
  reason: string;
};

export type FeeHead = { id: number; code: string; name: string };
export type FeeSession = { id: number; code: string; name: string };

export type FeeDue = {
  id: number;
  fee_head: FeeHead | null;
  academic_session: FeeSession | null;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  status: string;
  outstanding_balance?: string;
};

export type FeePayment = {
  id: number;
  receipt_number: string;
  amount: number;
  paid_at: string;
  method: string | null;
  status: string;
  transaction_reference: string | null;
};

export type FeeRefund = {
  id: number;
  refund_number: string;
  amount: number;
  reason: string;
  status: string;
  created_at: string;
  payment: { id: number; receipt_number: string } | null;
  approver: { id: number; name: string } | null;
  processor: { id: number; name: string } | null;
};

export type FeeAdjustment = {
  id: number;
  original_amount: number;
  adjusted_amount: number;
  revised_payable_amount: number;
  reason: string;
  adjustment_type: string;
  status: string;
  created_at: string;
  approval_reference: string | null;
};

export type FinanceResponse = {
  institution: { id: number; name: string; code: string } | null;
  summary: { total_due: number; total_paid: number; balance: number };
  dues: FeeDue[];
  outstanding_dues: FeeDue[];
  payments: FeePayment[];
  refunds: FeeRefund[];
  adjustment_requests: FeeAdjustment[];
};

export type RefundRequestInput = {
  fee_payment_id: number;
  amount: number;
  reason_code?: "excess_payment" | "duplicate_payment" | "admission_withdrawal" | "course_or_fee_change" | "other";
  reason: string;
};

export type FeeAdjustmentRequestInput = {
  revised_payable_amount: number;
  adjustment_type: "lump_sum_settlement" | "partial_waiver";
  reason: string;
};

export type FeePaymentOrder = {
  id: number;
  amount: number;
  currency: string;
  status: string;
  razorpay_order_id: string | null;
  receipt: string | null;
  created_at: string;
};

export type PaymentOrderCreateInput = {
  fee_due_id: number;
  amount: number;
};

export type PaymentOrderVerifyInput = {
  payment_order_id: number;
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

export type StudentServiceRequest = {
  id: number;
  request_number: string;
  request_type: string;
  subject: string;
  description: string;
  status: string;
  created_at: string;
};

export type ServiceRequestInput = {
  request_type: "grievance" | "general" | "bonafide_certificate" | "transcript" | "fee_receipt_copy" | "other_document";
  subject: string;
  description: string;
};

export type LeaveApplicationInput = {
  leave_type: "medical" | "personal" | "family" | "official" | "other";
  from_date: string;
  to_date: string;
  reason: string;
};

export type NotificationData = {
  title?: string;
  message?: string;
  action_url?: string;
  action_label?: string;
  category?: string;
  [key: string]: unknown;
};

export type Notification = {
  id: string;
  type: string;
  data: NotificationData;
  read_at: string | null;
  created_at: string;
};

export type NotificationPage = {
  notifications: {
    current_page: number;
    data: Notification[];
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
  unread_count: number;
  categories: { key: string; label: string; description: string; default_channels: Record<string, boolean> }[];
};

export type NotificationPreferenceChannel = {
  in_app: boolean;
  email: boolean;
};

export type NotificationPreferenceItem = {
  category: string;
  label: string;
  description: string;
  channels: NotificationPreferenceChannel;
};

export type NotificationPreferencesResponse = {
  preferences: NotificationPreferenceItem[];
  editable: boolean;
};

export type NotificationPreferenceUpdate = {
  category: string;
  channels: NotificationPreferenceChannel;
};

/* ======================================================
   STUDENT SERVICE
   ====================================================== */

class StudentService {
  async getProfile(): Promise<StudentProfile> {
    const { data } = await api.get<{ student: StudentProfile }>("/student-portal/profile");
    return data.student;
  }

  async updateProfile(input: UpdateProfileInput) {
    const { data } = await api.patch<{ message: string; student: StudentProfile }>(
      "/student-portal/profile",
      input,
    );
    return data;
  }

  async getAcademic(): Promise<AcademicResponse> {
    const { data } = await api.get<AcademicResponse>("/student-portal/academic");
    return data;
  }

  async getCalendar(): Promise<CalendarEvent[]> {
    const { data } = await api.get<{ events: CalendarEvent[] }>("/student-portal/calendar");
    return data.events;
  }

  async getTimetable(): Promise<TimetableResponse> {
    const { data } = await api.get<TimetableResponse>("/student-portal/timetable");
    return data;
  }

  async getAttendance(): Promise<AttendanceResponse> {
    const { data } = await api.get<AttendanceResponse>("/student-portal/attendance");
    return data;
  }

  async getExaminations(): Promise<Examination[]> {
    const { data } = await api.get<{ examinations: Examination[] }>("/student-portal/examinations");
    return data.examinations;
  }

  async getHallTicket(examId: number): Promise<HallTicket> {
    const { data } = await api.get<HallTicket>(`/student-portal/examinations/${examId}/hall-ticket`);
    return data;
  }

  /* ----------------------------------------------------
     Revaluation (Phase 5 — Examinations)
     GET /examinations/revaluations
     POST /examinations/revaluations
  ---------------------------------------------------- */

  async getRevaluations(): Promise<Revaluation[]> {
    const { data } = await api.get<{ revaluations: Revaluation[] }>("/examinations/revaluations");
    return data.revaluations ?? [];
  }

  async createRevaluation(input: RevaluationRequestInput): Promise<{ message: string; revaluation: Revaluation }> {
    const { data } = await api.post<{ message: string; revaluation: Revaluation }>(
      "/examinations/revaluations",
      input,
    );
    return data;
  }

  async getFinance(): Promise<FinanceResponse> {
    const { data } = await api.get<FinanceResponse>("/student-portal/finance");
    return data;
  }

  async createRefundRequest(input: RefundRequestInput) {
    const { data } = await api.post<{ message: string; refund: FeeRefund }>(
      "/student-portal/finance/refund-requests",
      input,
    );
    return data;
  }

  async createFeeAdjustmentRequest(input: FeeAdjustmentRequestInput) {
    const { data } = await api.post<{ message: string; request: FeeAdjustment }>(
      "/student-portal/finance/fee-adjustment-requests",
      input,
    );
    return data;
  }

  /* ----------------------------------------------------
     CREATE PAYMENT ORDER
     POST /student-portal/finance/payment-orders
  ---------------------------------------------------- */

  async createPaymentOrder(input: PaymentOrderCreateInput): Promise<FeePaymentOrder> {
    const { data } = await api.post<FeePaymentOrder>(
      "/student-portal/finance/payment-orders",
      input,
    );
    return data;
  }

  /* ----------------------------------------------------
     VERIFY PAYMENT
     POST /student-portal/finance/payment-orders/verify
  ---------------------------------------------------- */

  async verifyPaymentOrder(input: PaymentOrderVerifyInput): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      "/student-portal/finance/payment-orders/verify",
      input,
    );
    return data;
  }

  async getServices(): Promise<{ requests: StudentServiceRequest[]; notices: CalendarEvent[] }> {
    const { data } = await api.get<{ requests: StudentServiceRequest[]; notices: CalendarEvent[] }>(
      "/student-portal/services",
    );
    return data;
  }

  async createServiceRequest(input: ServiceRequestInput) {
    const { data } = await api.post<{ message: string; request: StudentServiceRequest }>(
      "/student-portal/services/requests",
      input,
    );
    return data;
  }

  async getLeaveApplications(): Promise<LeaveApplication[]> {
    const { data } = await api.get<{ leave_applications: LeaveApplication[] }>(
      "/student-portal/leave-applications",
    );
    return data.leave_applications;
  }

  async createLeaveApplication(input: LeaveApplicationInput) {
    const { data } = await api.post<{ message: string; leave_application: LeaveApplication }>(
      "/student-portal/leave-applications",
      input,
    );
    return data;
  }

  async getNotifications(params: {
    status?: "all" | "unread" | "read";
    q?: string;
    per_page?: number;
    page?: number;
  } = {}): Promise<NotificationPage> {
    const { data } = await api.get<NotificationPage>("/notifications", { params });
    return data;
  }

  async markNotificationRead(id: string) {
    const { data } = await api.patch<{ notification: Notification; unread_count: number }>(
      `/notifications/${id}/read`,
    );
    return data;
  }

  async markAllNotificationsRead() {
    const { data } = await api.post<{ message: string; updated: number; unread_count: number }>(
      "/notifications/read-all",
    );
    return data;
  }

  /* ----------------------------------------------------
     NOTIFICATION PREFERENCES
     GET /notifications/preferences
     PUT /notifications/preferences
  ---------------------------------------------------- */

  async getNotificationPreferences(): Promise<NotificationPreferencesResponse> {
    const { data } = await api.get<NotificationPreferencesResponse>(
      "/notifications/preferences",
    );
    return data;
  }

  async updateNotificationPreferences(
    preferences: NotificationPreferenceUpdate[],
  ): Promise<NotificationPreferencesResponse> {
    const { data } = await api.put<NotificationPreferencesResponse>(
      "/notifications/preferences",
      preferences,
    );
    return data;
  }
}

export const studentApi = new StudentService();