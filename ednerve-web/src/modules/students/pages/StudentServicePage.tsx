import { OolaButton } from "../../../components";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Download,
  FileBadge,
  FileText,
  GraduationCap,
  IndianRupee,
  LoaderCircle,
  RefreshCw,
  Send,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import apiClient from "../../../shared/lib/api-client";
// API resources are shaped by the Laravel resource serializers.
// Keep the record boundary explicit while preserving the existing field access contract.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;
type ApiState = { loading: boolean; error: string; data: AnyRecord | null };

const money = (value: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
const date = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const text = (value: unknown) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
const statusClass = (value: unknown) =>
  `student-status student-status-${String(value ?? "unknown")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")}`;

function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error !== "object" || error === null || !("response" in error))
    return fallback;
  const response = (error as { response?: { data?: { message?: unknown } } })
    .response;
  const message = response?.data?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}

function DataTable({
  columns,
  rows,
  empty = "No records are available.",
}: {
  columns: Array<{
    key: string;
    label: string;
    header?: React.ReactNode;
    render?: (row: AnyRecord) => React.ReactNode;
  }>;
  rows: AnyRecord[];
  empty?: string;
}) {
  if (!rows.length)
    return (
      <div className="student-empty">
        <FileText size={22} />
        <span>{empty}</span>
      </div>
    );
  return (
    <div className="student-table-wrap">
      <table className="student-data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.header ?? column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={
                row.id ??
                row.request_number ??
                `${row.subject_id ?? row.code ?? "row"}-${index}`
              }
            >
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render ? column.render(row) : text(row[column.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <div className="student-portal-stat">
      <span className="student-portal-stat-icon">
        <Icon size={21} />
      </span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </div>
  );
}

export default function StudentServicePage() {
  const location = useLocation();
  const page = location.pathname.split("/").filter(Boolean).pop() ?? "profile";
  const [state, setState] = useState<ApiState>({
    loading: true,
    error: "",
    data: null,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    phone: "",
    guardian_name: "",
    guardian_relation: "",
    guardian_phone: "",
    address_line: "",
    city: "",
    state: "",
    pin_code: "",
  });
  const [requestForm, setRequestForm] = useState({
    request_type: "grievance",
    subject: "",
    description: "",
  });
  const [ticket, setTicket] = useState<AnyRecord | null>(null);
  const [ticketError, setTicketError] = useState("");
  const [leaveForm, setLeaveForm] = useState({ leave_type: "medical", from_date: "", to_date: "", reason: "" });
  const [leaveFile, setLeaveFile] = useState<File | null>(null);
  const [selectedDueIds, setSelectedDueIds] = useState<number[]>([]);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [feeAdjustmentBusy, setFeeAdjustmentBusy] = useState(false);
  const [feeAdjustmentForm, setFeeAdjustmentForm] = useState({
    request_type: "lump_sum_settlement" as "lump_sum_settlement" | "refund",
    revised_payable_amount: "",
    adjustment_type: "admission_fee",
    fee_payment_id: "",
    refund_amount: "",
    refund_reason: "excess_payment",
    reason: "",
  });
  const payableDueIds = useMemo(
    () =>
      (Array.isArray(state.data?.outstanding_dues) ? state.data.outstanding_dues : [])
        .filter(
          (due: AnyRecord) =>
            (due.status === "pending" || due.status === "partial") &&
            Number(due.amount) > Number(due.paid_amount),
        )
        .map((due: AnyRecord) => Number(due.id)),
    [state.data],
  );
  const allPayableDuesSelected =
    payableDueIds.length > 0 &&
    payableDueIds.every((id) => selectedDueIds.includes(id));
  const somePayableDuesSelected =
    payableDueIds.some((id) => selectedDueIds.includes(id)) &&
    !allPayableDuesSelected;
  const selectedOutstandingAmount = (Array.isArray(state.data?.outstanding_dues) ? state.data.outstanding_dues : [])
    .filter((due: AnyRecord) => selectedDueIds.includes(Number(due.id)))
    .reduce((sum: number, due: AnyRecord) => sum + Math.max(0, Number(due.amount) - Number(due.paid_amount)), 0);

  const endpoint = useMemo(() => {
    if (page === "profile") return "/student-portal/profile";
    if (
      page === "programme" ||
      page === "subject-registration" ||
      page === "learning-materials"
    )
      return "/student-portal/academic";
    if (page === "academic-calendar") return "/student-portal/calendar";
    if (page === "attendance" || page === "leave") return "/student-portal/attendance";
    if (page === "timetable") return "/student-portal/timetable";
    if (page === "examinations") return "/student-portal/examinations";
    if (page === "fees") return "/student-portal/finance";
    return "/student-portal/services";
  }, [page]);

  const load = useCallback(async () => {
    // Yield before changing state so the effect only starts asynchronous work.
    await Promise.resolve();
    setState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const response = await apiClient.get(endpoint);
      setState({ loading: false, error: "", data: response.data as AnyRecord });
      const student = (response.data as AnyRecord).student;
      if (student)
        setForm({
          phone: student.user?.phone ?? "",
          guardian_name: student.guardian_name ?? "",
          guardian_relation: student.guardian_relation ?? "",
          guardian_phone: student.guardian_phone ?? "",
          address_line: student.address_line ?? "",
          city: student.city ?? "",
          state: student.state ?? "",
          pin_code: student.pin_code ?? "",
        });
    } catch (error: unknown) {
      setState({
        loading: false,
        error: apiErrorMessage(
          error,
          "Unable to load this student workspace page.",
        ),
        data: null,
      });
    }
  }, [endpoint]);

  useEffect(() => {
    let cancelled = false;

    const fetchPage = async () => {
      try {
        const response = await apiClient.get(endpoint);
        if (cancelled) return;

        const responseData = response.data as AnyRecord;
        setState({ loading: false, error: "", data: responseData });

        const student = responseData.student;
        if (student) {
          setForm({
            phone: student.user?.phone ?? "",
            guardian_name: student.guardian_name ?? "",
            guardian_relation: student.guardian_relation ?? "",
            guardian_phone: student.guardian_phone ?? "",
            address_line: student.address_line ?? "",
            city: student.city ?? "",
            state: student.state ?? "",
            pin_code: student.pin_code ?? "",
          });
        }
      } catch (error: unknown) {
        if (cancelled) return;
        setState({
          loading: false,
          error: apiErrorMessage(
            error,
            "Unable to load this student workspace page.",
          ),
          data: null,
        });
      }
    };

    void fetchPage();
    return () => {
      cancelled = true;
    };
  }, [endpoint]);

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      await apiClient.patch("/student-portal/profile", form);
      setNotice("Your profile information has been updated.");
      await load();
    } catch (error: unknown) {
      setNotice(apiErrorMessage(error, "Profile update failed."));
    } finally {
      setSaving(false);
    }
  };

  const submitRequest = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      await apiClient.post("/student-portal/services/requests", requestForm);
      setRequestForm({
        request_type: "grievance",
        subject: "",
        description: "",
      });
      setNotice("Your request has been submitted successfully.");
      await load();
    } catch (error: unknown) {
      setNotice(apiErrorMessage(error, "Unable to submit your request."));
    } finally {
      setSaving(false);
    }
  };

  const submitLeave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true); setNotice("");
    try {
      const payload = new FormData();
      Object.entries(leaveForm).forEach(([key, value]) => payload.append(key, value));
      if (leaveFile) payload.append("supporting_document", leaveFile);
      await apiClient.post("/student-portal/leave-applications", payload);
      setLeaveForm({ leave_type: "medical", from_date: "", to_date: "", reason: "" });
      setLeaveFile(null);
      setNotice("Leave application submitted for institutional review.");
      await load();
    } catch (error: unknown) { setNotice(apiErrorMessage(error, "Unable to submit leave application.")); }
    finally { setSaving(false); }
  };

  const paySelectedDues = async () => {
    if (!selectedDueIds.length) { setNotice("Select at least one outstanding fee item."); return; }
    setPaymentBusy(true); setNotice("");
    try {
      const scriptUrl = "https://checkout.razorpay.com/v1/checkout.js";
      if (!(window as Window & { Razorpay?: unknown }).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script"); script.src = scriptUrl; script.onload = () => resolve(); script.onerror = () => reject(new Error("Unable to load Razorpay checkout.")); document.body.appendChild(script);
        });
      }
      const { data: created } = await apiClient.post("/student-portal/finance/payment-orders", { due_ids: selectedDueIds });
      const order = created.order as { order_id: string; amount: number; currency: string; key_id: string; name: string; description: string; receipt: string };
      type CheckoutResult = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
      type CheckoutInstance = { open: () => void; on: (event: string, callback: (error: { error?: { description?: string } }) => void) => void };
      type CheckoutOptions = { key: string; amount: number; currency: string; name: string; description: string; order_id: string; handler: (result: CheckoutResult) => void; modal: { ondismiss: () => void }; theme: { color: string } };
      const RazorpayCtor = (window as Window & { Razorpay?: new (options: CheckoutOptions) => CheckoutInstance }).Razorpay;
      if (!RazorpayCtor) throw new Error("Razorpay checkout did not initialise.");
      const checkout = new RazorpayCtor({ key: order.key_id, amount: order.amount, currency: order.currency, name: order.name, description: order.description, order_id: order.order_id, theme: { color: "#e65a8a" }, modal: { ondismiss: () => setPaymentBusy(false) }, handler: async (result) => {
        try { await apiClient.post("/student-portal/finance/payment-orders/verify", { order_id: result.razorpay_order_id, payment_id: result.razorpay_payment_id, signature: result.razorpay_signature }); setNotice("Payment verified successfully. Your receipt is available in payment history."); setSelectedDueIds([]); await load(); }
        catch (error: unknown) { setNotice(apiErrorMessage(error, "Payment verification is pending. Do not retry until the transaction is checked.")); }
        finally { setPaymentBusy(false); }
      } });
      checkout.on("payment.failed", (failure) => { setNotice(failure.error?.description ?? "Payment failed. No fee has been marked as paid."); setPaymentBusy(false); });
      checkout.open();
    } catch (error: unknown) { setNotice(apiErrorMessage(error, "Unable to start payment.")); setPaymentBusy(false); }
  };

  const data = state.data ?? {};

  const printPaymentReceipt = (payment: AnyRecord) => {
    const institutionName = String(data.institution?.name ?? "OolaEdNerve Institution");
    const escapeHtml = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
    const printWindow = window.open("", "_blank", "width=760,height=700");
    if (!printWindow) { setNotice("Please allow pop-ups to print your receipt."); return; }
    printWindow.document.write(`<!doctype html><html><head><title>Receipt ${escapeHtml(payment.receipt_number)}</title><style>body{font:14px Arial,sans-serif;color:#172b3a;padding:36px}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:12px;border:1px solid #ccd5dc}.label{font-weight:bold;width:35%}.amount{text-align:right;font-size:20px;font-weight:bold;margin-top:24px}@media print{button{display:none}}</style></head><body><h1>${escapeHtml(institutionName)}</h1><h2>Payment Receipt</h2><table><tr><td class="label">Receipt number</td><td>${escapeHtml(payment.receipt_number)}</td></tr><tr><td class="label">Payment date</td><td>${escapeHtml(date(payment.paid_at))}</td></tr><tr><td class="label">Payment method</td><td>${escapeHtml(payment.payment_method)}</td></tr><tr><td class="label">Transaction reference</td><td>${escapeHtml(payment.reference)}</td></tr></table><p class="amount">Amount received: ${escapeHtml(money(payment.amount))}</p><button onclick="window.print()">Print</button></body></html>`);
    printWindow.document.close();
    printWindow.focus();
  };

  const openTicket = async (examId: number) => {
    setTicket(null);
    setTicketError("");
    try {
      const response = await apiClient.get(
        `/student-portal/examinations/${examId}/hall-ticket`,
      );
      setTicket(response.data as AnyRecord);
    } catch (error: unknown) {
      setTicketError(apiErrorMessage(error, "Hall ticket is not available."));
    }
  };

  const submitFeeAdjustmentRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (feeAdjustmentForm.reason.trim().length < 5) {
      setNotice("Please provide a reason for your request.");
      return;
    }
    setFeeAdjustmentBusy(true);
    setNotice("");
    try {
      if (feeAdjustmentForm.request_type === "refund") {
        const amount = Number(feeAdjustmentForm.refund_amount);
        const paymentId = Number(feeAdjustmentForm.fee_payment_id);
        if (!paymentId || !Number.isFinite(amount) || amount <= 0) {
          setNotice("Select a payment receipt and enter a valid refund amount.");
          return;
        }
        await apiClient.post("/student-portal/finance/refund-requests", {
          fee_payment_id: paymentId,
          amount,
          reason_code: feeAdjustmentForm.refund_reason,
          reason: feeAdjustmentForm.reason.trim(),
        });
        setNotice("Refund request submitted to the Finance Office for review.");
      } else {
        const revisedPayable = Number(feeAdjustmentForm.revised_payable_amount);
        if (!Number.isFinite(revisedPayable) || revisedPayable < 0) {
          setNotice("Enter a valid proposed lump-sum payable amount.");
          return;
        }
        if (feeAdjustmentForm.reason.trim().length < 10) {
          setNotice("Please provide a reason of at least 10 characters.");
          return;
        }
        await apiClient.post("/student-portal/finance/fee-adjustment-requests", {
          revised_payable_amount: revisedPayable,
          adjustment_type: feeAdjustmentForm.adjustment_type,
          reason: feeAdjustmentForm.reason.trim(),
        });
        setNotice("Fee adjustment request submitted for institutional review.");
      }
      setFeeAdjustmentForm({ request_type: "lump_sum_settlement", revised_payable_amount: "", adjustment_type: "admission_fee", fee_payment_id: "", refund_amount: "", refund_reason: "excess_payment", reason: "" });
      await load();
    } catch (error: unknown) {
      setNotice(apiErrorMessage(error, "Unable to submit your fee request."));
    } finally {
      setFeeAdjustmentBusy(false);
    }
  };

  return (
    <div className="student-portal-page">
      <div className="student-portal-actions">
        <OolaButton
          type="button"
          className="student-portal-refresh"
          onClick={() => void load()}
          disabled={state.loading}
        >
          <RefreshCw size={16} /> Refresh
        </OolaButton>
      </div>

      {state.error && (
        <div className="student-portal-alert error">
          <AlertCircle size={17} />
          {state.error}
        </div>
      )}
      {notice && (
        <div className="student-portal-alert success">
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}
      {state.loading ? (
        <div className="student-portal-loading">
          <LoaderCircle className="spin" size={24} /> Loading your information…
        </div>
      ) : null}

      {!state.loading && !state.error && page === "profile" && data.student && (
        <form className="student-portal-panel" onSubmit={saveProfile}>
          <div className="student-portal-panel-title">
            <UserRound />
            <div>
              <h2>Personal and student identity</h2>
              <p>
                Official academic identity is maintained by the institution. You
                can update your contact and guardian details.
              </p>
            </div>
          </div>
          <div className="student-profile-grid">
            <ReadField label="Full name" value={data.student.user?.name} />
            <ReadField label="Email address" value={data.student.user?.email} />
            <ReadField
              label="Registration number"
              value={data.student.registration_number}
            />
            <ReadField
              label="Application number"
              value={data.student.application_number}
            />
            <ReadField label="Programme" value={data.student.programme?.name} />
            <ReadField
              label="Academic session"
              value={data.student.academic_session?.name}
            />
            <ReadField label="Date of birth" value={date(data.student.dob)} />
            <ReadField label="Gender" value={data.student.gender} />
            <ReadField label="Father's name" value={data.student.father_name} />
            <ReadField label="Mother's name" value={data.student.mother_name} />
            <ReadField
              label="Enrollment status"
              value={data.student.enrollment_status}
            />
            <ReadField
              label="Admission date"
              value={date(data.student.admitted_on)}
            />
          </div>
          <h3 className="student-portal-section-heading">
            Contact and guardian information
          </h3>
          <div className="student-form-grid">
            <Field
              label="Phone"
              value={form.phone}
              onChange={(v) => setForm({ ...form, phone: v })}
            />
            <Field
              label="Guardian name"
              value={form.guardian_name}
              onChange={(v) => setForm({ ...form, guardian_name: v })}
            />
            <Field
              label="Guardian relationship"
              value={form.guardian_relation}
              onChange={(v) => setForm({ ...form, guardian_relation: v })}
            />
            <Field
              label="Guardian phone"
              value={form.guardian_phone}
              onChange={(v) => setForm({ ...form, guardian_phone: v })}
            />
            <Field
              label="City"
              value={form.city}
              onChange={(v) => setForm({ ...form, city: v })}
            />
            <Field
              label="State"
              value={form.state}
              onChange={(v) => setForm({ ...form, state: v })}
            />
            <Field
              label="PIN code"
              value={form.pin_code}
              onChange={(v) => setForm({ ...form, pin_code: v })}
            />
            <label className="student-form-field full">
              <span>Address</span>
              <textarea
                value={form.address_line}
                onChange={(e) =>
                  setForm({ ...form, address_line: e.target.value })
                }
                rows={3}
              />
            </label>
          </div>
          <div className="student-portal-actions">
            <OolaButton className="student-primary-button" disabled={saving}>
              {saving ? "Saving…" : "Save contact details"}
            </OolaButton>
          </div>
        </form>
      )}

      {!state.loading &&
        !state.error &&
        (page === "programme" ||
          page === "subject-registration" ||
          page === "learning-materials") && (
          <>
            <section className="student-portal-panel">
              <h2>My programme</h2>
              <div className="student-profile-grid">
                <ReadField
                  label="Programme"
                  value={data.student?.programme?.name}
                />
                <ReadField
                  label="Programme code"
                  value={data.student?.programme?.code}
                />
                <ReadField
                  label="Academic session"
                  value={data.student?.academic_session?.name}
                />
                <ReadField
                  label="Current semester"
                  value={data.student?.academic_section?.semester}
                />
                <ReadField
                  label="Section"
                  value={
                    data.student?.academic_section?.name ??
                    data.student?.academic_section?.code
                  }
                />
                <ReadField
                  label="Enrollment status"
                  value={data.student?.enrollment_status}
                />
              </div>
            </section>
            <section className="student-portal-panel">
              <h2>Programme curriculum</h2>
              <DataTable
                rows={data.curriculum ?? []}
                columns={[
                  { key: "semester", label: "Semester" },
                  { key: "code", label: "Subject code" },
                  { key: "name", label: "Subject" },
                  { key: "requirement_type", label: "Category" },
                  { key: "credits", label: "Credits" },
                ]}
                empty="No published curriculum subjects are available for your programme."
              />
            </section>
            <section className="student-portal-panel">
              <h2>My subject registrations</h2>
              <DataTable
                rows={data.registrations ?? []}
                columns={[
                  { key: "id", label: "Ref." },
                  {
                    key: "programme_subject",
                    label: "Subject",
                    render: (r) => r.programme_subject?.subject?.name ?? "—",
                  },
                  { key: "semester", label: "Semester" },
                  {
                    key: "academic_session",
                    label: "Session",
                    render: (r) => r.academic_session?.name ?? "—",
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (r) => (
                      <span className={statusClass(r.status)}>{r.status}</span>
                    ),
                  },
                ]}
                empty="No subject registrations are recorded yet."
              />
            </section>
            {page === "learning-materials" && (
              <section className="student-portal-panel">
                <h2>Teaching plan and learning progress</h2>
                <p className="student-muted">
                  This view shows published teaching-plan topics for your
                  programme and section. Assignment distribution, file materials
                  and student submissions are not yet represented in the current
                  API.
                </p>
                <DataTable
                  rows={data.learning_plan ?? []}
                  columns={[
                    {
                      key: "subject",
                      label: "Subject",
                      render: (r) =>
                        `${r.subject?.code ?? ""} ${r.subject?.name ?? ""}`,
                    },
                    { key: "unit_number", label: "Unit" },
                    { key: "topic", label: "Topic" },
                    {
                      key: "planned_date",
                      label: "Planned",
                      render: (r) => date(r.planned_date),
                    },
                    {
                      key: "taught_date",
                      label: "Taught",
                      render: (r) => date(r.taught_date),
                    },
                    {
                      key: "status",
                      label: "Status",
                      render: (r) => (
                        <span className={statusClass(r.status)}>
                          {r.status}
                        </span>
                      ),
                    },
                    {
                      key: "faculty",
                      label: "Faculty",
                      render: (r) => r.faculty?.name ?? "—",
                    },
                  ]}
                  empty="No teaching-plan topics are available for your programme and section."
                />
              </section>
            )}
          </>
        )}

      {!state.loading && !state.error && page === "academic-calendar" && (
        <section className="student-portal-panel">
          <h2>Academic calendar</h2>
          <DataTable
            rows={data.events ?? []}
            columns={[
              {
                key: "starts_on",
                label: "Date",
                render: (r) => date(r.starts_on),
              },
              { key: "title", label: "Event" },
              { key: "event_type", label: "Type" },
              {
                key: "ends_on",
                label: "Until",
                render: (r) => date(r.ends_on),
              },
              { key: "description", label: "Details" },
            ]}
            empty="No active academic calendar events are published for your session."
          />
        </section>
      )}

      {!state.loading && !state.error && (page === "attendance" || page === "leave") && (
        <>
          <div className="student-portal-stats">
            <Stat
              label="Classes attended"
              value={`${data.overall?.present ?? 0}`}
              icon={CheckCircle2}
            />
            <Stat
              label="Classes recorded"
              value={`${data.overall?.total ?? 0}`}
              icon={CalendarDays}
            />
            <Stat
              label="Overall attendance"
              value={`${data.overall?.percentage ?? 0}%`}
              icon={GraduationCap}
            />
          </div>
          <section className="student-portal-panel">
            <h2>Subject-wise attendance</h2>
            <DataTable
              rows={data.summary ?? []}
              columns={[
                { key: "code", label: "Code" },
                { key: "name", label: "Subject" },
                { key: "present", label: "Present" },
                { key: "absent", label: "Absent" },
                { key: "late", label: "Late" },
                { key: "total", label: "Total" },
                {
                  key: "percentage",
                  label: "Attendance",
                  render: (r) => `${r.percentage}%`,
                },
              ]}
              empty="No attendance has been recorded yet."
            />
          </section>
          <section className="student-portal-panel">
            <h2>Attendance history</h2>
            <DataTable
              rows={data.history ?? []}
              columns={[
                { key: "date", label: "Date", render: (r) => date(r.date) },
                { key: "code", label: "Subject code" },
                { key: "name", label: "Subject" },
                {
                  key: "status",
                  label: "Status",
                  render: (r) => (
                    <span className={statusClass(r.status)}>{r.status}</span>
                  ),
                },
                { key: "remarks", label: "Remarks" },
              ]}
              empty="No attendance history is available."
            />
          </section>
          <section className="student-portal-panel">
            <h2>Apply for leave</h2>
            <p className="student-muted">Submit a leave request for review. Attendance records are changed only through the institution's authorised attendance process.</p>
            <form className="student-form-grid" onSubmit={submitLeave}>
              <label className="student-form-field"><span>Leave category</span><select value={leaveForm.leave_type} onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}><option value="medical">Medical</option><option value="personal">Personal</option><option value="family">Family</option><option value="official">Official</option><option value="other">Other</option></select></label>
              <label className="student-form-field"><span>From date</span><input type="date" min={new Date().toISOString().slice(0, 10)} value={leaveForm.from_date} onChange={(e) => setLeaveForm({ ...leaveForm, from_date: e.target.value })} required /></label>
              <label className="student-form-field"><span>To date</span><input type="date" min={leaveForm.from_date || new Date().toISOString().slice(0, 10)} value={leaveForm.to_date} onChange={(e) => setLeaveForm({ ...leaveForm, to_date: e.target.value })} required /></label>
              <label className="student-form-field"><span>Supporting document (PDF/JPG/PNG, max 5 MB)</span><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setLeaveFile(e.target.files?.[0] ?? null)} /></label>
              <label className="student-form-field full"><span>Reason</span><textarea rows={3} minLength={10} maxLength={3000} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} required /></label>
              <div className="student-portal-actions"><OolaButton className="student-primary-button" disabled={saving}>{saving ? "Submitting…" : "Submit leave application"}</OolaButton></div>
            </form>
          </section>
          <section className="student-portal-panel"><h2>My leave applications</h2><DataTable rows={data.leave_applications ?? []} columns={[{ key: "request_number", label: "Request" }, { key: "leave_type", label: "Category" }, { key: "from_date", label: "From", render: (r) => date(r.from_date) }, { key: "to_date", label: "To", render: (r) => date(r.to_date) }, { key: "status", label: "Status", render: (r) => <span className={statusClass(r.status)}>{r.status}</span> }, { key: "review_remarks", label: "Review remarks" }]} empty="You have not submitted any leave applications." /></section>
        </>
      )}

      {!state.loading && !state.error && page === "timetable" && (
        <section className="student-portal-panel">
          <h2>Weekly class timetable</h2>
          <DataTable
            rows={data.timetable ?? []}
            columns={[
              {
                key: "day_of_week",
                label: "Day",
                render: (r) =>
                  [
                    "",
                    "Monday",
                    "Tuesday",
                    "Wednesday",
                    "Thursday",
                    "Friday",
                    "Saturday",
                  ][Number(r.day_of_week)] ?? "—",
              },
              { key: "period_no", label: "Period" },
              {
                key: "subject",
                label: "Subject",
                render: (r) =>
                  `${r.subject?.code ?? ""} ${r.subject?.name ?? ""}`,
              },
              {
                key: "faculty",
                label: "Faculty",
                render: (r) => r.faculty?.name ?? "—",
              },
              { key: "room", label: "Room" },
            ]}
            empty={
              data.message ??
              "No timetable has been published for your section."
            }
          />
        </section>
      )}

      {!state.loading && !state.error && page === "examinations" && (
        <section className="student-portal-panel">
          <h2>Examination schedule and results</h2>
          {(data.examinations ?? []).length === 0 ? (
            <div className="student-empty">
              <CalendarDays />
              <span>
                No examinations have been scheduled for your current academic
                section.
              </span>
            </div>
          ) : (
            (data.examinations ?? []).map((exam: AnyRecord) => (
              <article className="student-exam-card" key={exam.id}>
                <div className="student-exam-card-head">
                  <div>
                    <h3>{exam.title}</h3>
                    <p>
                      {text(exam.kind)} · {text(exam.academic_session?.name)}
                    </p>
                  </div>
                  <span className={statusClass(exam.status)}>
                    {exam.status}
                  </span>
                </div>
                <DataTable
                  rows={exam.subjects ?? []}
                  columns={[
                    { key: "code", label: "Code" },
                    { key: "name", label: "Subject" },
                    { key: "date", label: "Date", render: (r) => date(r.date) },
                    { key: "start_time", label: "Start" },
                    { key: "end_time", label: "End" },
                    { key: "venue", label: "Venue" },
                  ]}
                />
                {exam.result && (
                  <div className="student-result-strip">
                    <strong>Result:</strong> {exam.result.percentage}% · Grade{" "}
                    {exam.result.grade} · {exam.result.result_status}
                  </div>
                )}
                {exam.hall_ticket_available && (
                  <OolaButton
                    className="student-secondary-button"
                    onClick={() => void openTicket(exam.id)}
                  >
                    <Download size={15} /> View hall ticket
                  </OolaButton>
                )}
                {exam.eligibility_blocked && (
                  <p className="student-muted">
                    Hall ticket is currently withheld. Please contact the
                    examination office.
                  </p>
                )}
              </article>
            ))
          )}
          {ticketError && (
            <div className="student-portal-alert error">{ticketError}</div>
          )}
          {ticket && (
            <div className="student-ticket">
              <div>
                <h3>{ticket.institution?.name}</h3>
                <p>HALL TICKET · {ticket.hall_ticket_number}</p>
              </div>
              <strong>{ticket.exam?.title}</strong>
              <p>
                {ticket.student?.user?.name} ·{" "}
                {ticket.student?.registration_number}
              </p>
              <DataTable
                rows={ticket.exam?.subjects ?? []}
                columns={[
                  {
                    key: "subject",
                    label: "Subject",
                    render: (r) => r.subject?.name ?? "—",
                  },
                  {
                    key: "exam_date",
                    label: "Date",
                    render: (r) => date(r.exam_date),
                  },
                  { key: "start_time", label: "Start" },
                  { key: "end_time", label: "End" },
                  { key: "venue", label: "Venue" },
                ]}
              />
              <OolaButton
                className="student-secondary-button"
                onClick={() => window.print()}
              >
                Print hall ticket
              </OolaButton>
            </div>
          )}
        </section>
      )}

      {!state.loading && !state.error && page === "fees" && (
        <>
          <div className="student-portal-stats">
            <Stat
              label="Total assessed"
              value={money(data.summary?.total_due)}
              icon={IndianRupee}
            />
            <Stat
              label="Total paid"
              value={money(data.summary?.total_paid)}
              icon={CheckCircle2}
            />
            <Stat
              label="Outstanding balance"
              value={money(data.summary?.balance)}
              icon={AlertCircle}
            />
          </div>
          <section className="student-portal-panel">
            <h2>Fee dues & outstanding balance</h2>
            <p className="student-muted">Each row shows the amount still outstanding for that fee head. Select one or more fee heads to pay their remaining balances, including balances left after an earlier partial payment.</p>
            <DataTable
              rows={data.outstanding_dues ?? []}
              columns={[
                {
                  key: "select",
                  label: "Pay",
                  header: (
                    <input
                      type="checkbox"
                      aria-label="Select all payable fee heads"
                      checked={allPayableDuesSelected}
                      ref={(element) => {
                        if (element) element.indeterminate = somePayableDuesSelected;
                      }}
                      disabled={payableDueIds.length === 0 || paymentBusy}
                      onChange={(event) =>
                        setSelectedDueIds((current) => {
                          if (event.target.checked) {
                            return Array.from(new Set([...current, ...payableDueIds]));
                          }
                          return current.filter((id) => !payableDueIds.includes(id));
                        })
                      }
                    />
                  ),
                  render: (r) =>
                    (r.status === "pending" || r.status === "partial") &&
                    Number(r.amount) > Number(r.paid_amount) ? (
                      <input
                        aria-label={`Select ${r.fee_head?.name ?? "fee"}`}
                        type="checkbox"
                        checked={selectedDueIds.includes(Number(r.id))}
                        disabled={paymentBusy}
                        onChange={(event) =>
                          setSelectedDueIds((current) =>
                            event.target.checked
                              ? Array.from(new Set([...current, Number(r.id)]))
                              : current.filter((id) => id !== Number(r.id)),
                          )
                        }
                      />
                    ) : "—",
                },
                {
                  key: "fee_head",
                  label: "Fee head",
                  render: (r) => r.fee_head?.name ?? "—",
                },
                {
                  key: "academic_session",
                  label: "Session",
                  render: (r) => r.academic_session?.name ?? r.academic_session?.code ?? "—",
                },
                {
                  key: "outstanding_balance",
                  label: "Outstanding balance",
                  render: (r) =>
                    money(Math.max(0, Number(r.outstanding_balance ?? (Number(r.amount) - Number(r.paid_amount))))),
                },
                {
                  key: "due_date",
                  label: "Due date",
                  render: (r) => date(r.due_date),
                },
                {
                  key: "status",
                  label: "Status",
                  render: (r) => (
                    <span className={statusClass(r.status)}>{r.status}</span>
                  ),
                },
              ]}
              empty="No fee dues are currently assigned to your account."
            />
            <div className="student-portal-actions student-fee-payment-actions">
              <div className="student-fee-selected-total">
                <span className="student-muted">Selected outstanding amount</span>
                <strong>{money(selectedOutstandingAmount)}</strong>
              </div>
              <OolaButton
                type="button"
                className="student-primary-button"
                disabled={paymentBusy || selectedDueIds.length === 0 || selectedOutstandingAmount <= 0}
                onClick={() => void paySelectedDues()}
              >
                {paymentBusy ? "Opening secure checkout…" : "Pay selected outstanding balance"}
              </OolaButton>
            </div>
          </section>
          <section className="student-portal-panel">
            <h2>Fee adjustment & refund requests</h2>
            <p className="student-muted">Submit a request to revise your payable fees or refund an eligible payment. Requests take effect only after review and approval by the institution's authorised Finance Officer/Admin.</p>
            <form onSubmit={submitFeeAdjustmentRequest} className="student-profile-grid">
              <label className="student-form-field">
                <span>Request type</span>
                <select value={feeAdjustmentForm.request_type} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, request_type: event.target.value as "lump_sum_settlement" | "refund", reason: "" }))} disabled={feeAdjustmentBusy}>
                  <option value="lump_sum_settlement">Lump-sum settlement / Fee reduction</option>
                  <option value="refund">Refund of excess payment</option>
                </select>
              </label>
              {feeAdjustmentForm.request_type === "lump_sum_settlement" ? <>
                <label className="student-form-field">
                  <span>Fee category</span>
                  <select value={feeAdjustmentForm.adjustment_type} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, adjustment_type: event.target.value }))} disabled={feeAdjustmentBusy}>
                    <option value="admission_fee">Admission fee</option><option value="tuition_fee">Tuition fee</option><option value="other_fee">Other fees</option>
                  </select>
                </label>
                <label className="student-form-field">
                  <span>Requested total payable amount (₹)</span>
                  <input type="number" min="0" max={Number(data.summary?.total_due ?? 0)} step="0.01" required value={feeAdjustmentForm.revised_payable_amount} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, revised_payable_amount: event.target.value }))} placeholder="Enter the lump-sum amount" disabled={feeAdjustmentBusy}/>
                </label>
              </> : <>
                <label className="student-form-field">
                  <span>Payment receipt</span>
                  <select required value={feeAdjustmentForm.fee_payment_id} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, fee_payment_id: event.target.value, refund_amount: "" }))} disabled={feeAdjustmentBusy}>
                    <option value="">Select a payment receipt</option>
                    {(data.payments ?? []).map((payment: AnyRecord) => {
                      const reserved = (data.refunds ?? []).filter((refund: AnyRecord) => Number(refund.fee_payment_id) === Number(payment.id) && ["pending_approval", "approved", "processed"].includes(refund.status)).reduce((sum: number, refund: AnyRecord) => sum + Number(refund.amount), 0);
                      const available = Math.max(0, Number(payment.amount) - reserved);
                      return available > 0 ? <option key={payment.id} value={payment.id}>{payment.receipt_number} — {money(payment.amount)} (refundable: {money(available)})</option> : null;
                    })}
                  </select>
                </label>
                <label className="student-form-field">
                  <span>Refund amount (₹)</span>
                  <input type="number" min="0.01" step="0.01" required value={feeAdjustmentForm.refund_amount} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, refund_amount: event.target.value }))} placeholder="Enter requested refund amount" disabled={feeAdjustmentBusy}/>
                </label>
                <label className="student-form-field">
                  <span>Reason for refund</span>
                  <select value={feeAdjustmentForm.refund_reason} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, refund_reason: event.target.value }))} disabled={feeAdjustmentBusy}>
                    <option value="excess_payment">Excess payment</option><option value="duplicate_payment">Duplicate payment</option><option value="admission_withdrawal">Admission withdrawal</option><option value="course_or_fee_change">Course / fee change</option><option value="other">Other</option>
                  </select>
                </label>
              </>}
              <label className="student-form-field" style={{ gridColumn: "1 / -1" }}>
                <span>{feeAdjustmentForm.request_type === "refund" ? "Additional explanation (required)" : "Reason for adjustment"}</span>
                <textarea required minLength={feeAdjustmentForm.request_type === "refund" ? 5 : 10} maxLength={1000} rows={3} value={feeAdjustmentForm.reason} onChange={(event) => setFeeAdjustmentForm((current) => ({ ...current, reason: event.target.value }))} placeholder={feeAdjustmentForm.request_type === "refund" ? "Provide details supporting your refund request." : "Explain why you are requesting to settle the fees at this amount."} disabled={feeAdjustmentBusy}/>
              </label>
              <div className="student-portal-actions" style={{ gridColumn: "1 / -1" }}>
                <OolaButton type="submit" className="student-primary-button" disabled={feeAdjustmentBusy || (feeAdjustmentForm.request_type === "refund" ? !feeAdjustmentForm.fee_payment_id || !feeAdjustmentForm.refund_amount : !feeAdjustmentForm.revised_payable_amount) || !feeAdjustmentForm.reason.trim()}>{feeAdjustmentBusy ? "Submitting request…" : feeAdjustmentForm.request_type === "refund" ? "Submit refund request" : "Submit fee adjustment request"}</OolaButton>
              </div>
            </form>
            <h3>Fee adjustment request history</h3>
            <DataTable rows={data.adjustment_requests ?? []} columns={[
              { key: "created_at", label: "Requested on", render: (row) => date(row.created_at) },
              { key: "original_amount", label: "Original assessed", render: (row) => money(row.original_amount) },
              { key: "revised_payable_amount", label: "Requested payable", render: (row) => money(row.revised_payable_amount) },
              { key: "reason", label: "Reason" },
              { key: "status", label: "Status", render: (row) => <span className={statusClass(row.status)}>{row.status}</span> },
              { key: "rejection_reason", label: "Review note", render: (row) => row.rejection_reason ?? "—" },
            ]} empty="You have not submitted any fee adjustment requests." />
            <h3>Refund request history</h3>
            <DataTable rows={data.refunds ?? []} columns={[
              { key: "refund_number", label: "Request reference" },
              { key: "payment", label: "Receipt", render: (row) => row.payment?.receipt_number ?? "—" },
              { key: "amount", label: "Amount", render: (row) => money(row.amount) },
              { key: "reason", label: "Reason" },
              { key: "created_at", label: "Requested on", render: (row) => date(row.created_at) },
              { key: "status", label: "Status", render: (row) => <span className={statusClass(row.status)}>{String(row.status).replaceAll("_", " ")}</span> },
              { key: "rejection_reason", label: "Finance note", render: (row) => row.rejection_reason ?? "—" },
            ]} empty="You have not submitted any refund requests." />
          </section>
          <section className="student-portal-panel">
            <h2>Payment history and receipts</h2>
            <DataTable rows={data.payments ?? []} columns={[
              { key: "receipt_number", label: "Receipt number" },
              { key: "paid_at", label: "Payment date", render: (row) => date(row.paid_at) },
              { key: "amount", label: "Amount", render: (row) => money(row.amount) },
              { key: "payment_method", label: "Method" },
              { key: "reference", label: "Reference" },
              { key: "print", label: "Receipt", render: (row) => <OolaButton type="button" className="student-secondary-button" onClick={() => printPaymentReceipt(row)}><Download size={14}/> Print receipt</OolaButton> },
            ]} empty="No payments have been recorded." />
          </section>
        </>
      )}

      {!state.loading &&
        !state.error &&
        (page === "documents" || page === "notices" || page === "requests") && (
          <>
            {page === "notices" && (
              <>
                <section className="student-portal-panel">
                  <div className="student-exam-card-head">
                    <div>
                      <h2>Personal Notifications</h2>
                      <p className="student-muted">
                        View your real-time ERP alerts (results, fee receipts, attendance, leave decisions) or manage email/in-app preferences.
                      </p>
                    </div>
                    <div className="student-portal-actions" style={{ marginTop: 0 }}>
                      <Link className="student-primary-button" to="/institution/notifications" style={{ textDecoration: "none" }}>
                        Open Notification Centre
                      </Link>
                      <Link className="student-secondary-button" to="/institution/notifications/preferences" style={{ textDecoration: "none" }}>
                        Preferences
                      </Link>
                    </div>
                  </div>
                </section>
                <section className="student-portal-panel">
                  <h2>Institution notices and academic announcements</h2>
                  <DataTable
                    rows={data.notices ?? []}
                    columns={[
                      {
                        key: "starts_on",
                        label: "Date",
                        render: (r) => date(r.starts_on),
                      },
                      { key: "title", label: "Notice / Event" },
                      { key: "event_type", label: "Category" },
                      { key: "description", label: "Details" },
                    ]}
                    empty="No active notices or academic announcements are published."
                  />
                </section>
              </>
            )}
            {(page === "documents" || page === "requests") && (
              <>
                <section className="student-portal-panel">
                  <div className="student-portal-panel-title">
                    <FileBadge />
                    <div>
                      <h2>
                        {page === "documents"
                          ? "Certificate and document requests"
                          : "Grievances and service requests"}
                      </h2>
                      <p>
                        Submit a request to the institution and track its status
                        here.
                      </p>
                    </div>
                  </div>
                  <form
                    className="student-request-form"
                    onSubmit={submitRequest}
                  >
                    <label className="student-form-field">
                      <span>Request type</span>
                      <select
                        value={requestForm.request_type}
                        onChange={(e) =>
                          setRequestForm({
                            ...requestForm,
                            request_type: e.target.value,
                          })
                        }
                      >
                        {(page === "documents"
                          ? [
                              ["bonafide_certificate", "Bonafide certificate"],
                              ["transcript", "Academic transcript"],
                              ["fee_receipt_copy", "Fee receipt copy"],
                              ["other_document", "Other document"],
                            ]
                          : [
                              ["grievance", "Grievance"],
                              ["general", "General request"],
                              ["other_document", "Document-related request"],
                            ]
                        ).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="student-form-field">
                      <span>Subject</span>
                      <input
                        required
                        maxLength={180}
                        value={requestForm.subject}
                        onChange={(e) =>
                          setRequestForm({
                            ...requestForm,
                            subject: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="student-form-field full">
                      <span>Description</span>
                      <textarea
                        required
                        rows={4}
                        maxLength={5000}
                        value={requestForm.description}
                        onChange={(e) =>
                          setRequestForm({
                            ...requestForm,
                            description: e.target.value,
                          })
                        }
                      />
                    </label>
                    <OolaButton
                      className="student-primary-button"
                      disabled={saving}
                    >
                      <Send size={15} />
                      {saving ? "Submitting…" : "Submit request"}
                    </OolaButton>
                  </form>
                </section>
                <section className="student-portal-panel">
                  <h2>My submitted requests</h2>
                  <DataTable
                    rows={data.requests ?? []}
                    columns={[
                      { key: "request_number", label: "Request number" },
                      { key: "request_type", label: "Type" },
                      { key: "subject", label: "Subject" },
                      {
                        key: "created_at",
                        label: "Submitted",
                        render: (r) => date(r.created_at),
                      },
                      {
                        key: "status",
                        label: "Status",
                        render: (r) => (
                          <span className={statusClass(r.status)}>
                            {r.status}
                          </span>
                        ),
                      },
                      { key: "staff_response", label: "Institution response" },
                    ]}
                    empty="You have not submitted any service requests yet."
                  />
                </section>
              </>
            )}
          </>
        )}
    </div>
  );
}

function ReadField({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="student-read-field">
      <span>{label}</span>
      <strong>{text(value)}</strong>
    </div>
  );
}
function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="student-form-field">
      <span>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
