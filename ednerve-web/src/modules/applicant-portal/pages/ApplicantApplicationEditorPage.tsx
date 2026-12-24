import { OolaAlert, OolaFormField, OolaInput } from "../../../components";
import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  applicantApi,
  type ApplicantApplication,
  type ApplicantApplicationForm,
  type ApplicantQualification,
  type ApplicantQualificationSubject,
  type ApplicantEntranceExam,
  type ApplicantFormField,
  type ApplicantApplicationDocument,
  type ApplicantClarification,
  type ApplicantPaymentOrder,
} from "../../../shared/services/applicant-portal-service";
import { useApplicantAuth } from "../auth-context";
import { getApplicantApiError } from "../api-error";
import { Button,
  Card,
  LoadingState,
  Select } from "../../../shared/ui";
type Step =
  | "programme"
  | "personal"
  | "contact"
  | "academic"
  | "documents"
  | "payment"
  | "review";
const steps: { key: Step; title: string; description: string }[] = [
  { key: "programme", title: "Programme", description: "Programme and admission intake" },
  { key: "documents", title: "Documents", description: "Upload documents for AI-assisted data capture" },
  { key: "personal", title: "Personal", description: "Review extracted identity and family details" },
  { key: "contact", title: "Contact", description: "Your correspondence details" },
  { key: "academic", title: "Academic", description: "Review your qualifications and entrance results" },
  { key: "payment", title: "Payment", description: "Application fee and payment history" },
  { key: "review", title: "Review & Submit", description: "Review your application" },
];
const emptyQualification = (): ApplicantQualification => ({
  qualification_level: "higher_secondary",
  qualification_name: "",
  result_status: "passed",
});

const configuredQualifyingSubjects = (
  rules: unknown,
): ApplicantQualificationSubject[] => {
  if (!rules || typeof rules !== "object") return [];
  const subjects = (rules as { subjects?: unknown }).subjects;
  if (!Array.isArray(subjects)) return [];
  return subjects.flatMap((item): ApplicantQualificationSubject[] => {
    const name = typeof item === "string"
      ? item.trim()
      : item && typeof item === "object" && "subject_name" in item
        ? String((item as { subject_name: unknown }).subject_name ?? "").trim()
        : "";
    if (!name) return [];
    const group = item && typeof item === "object" && "subject_group" in item
      ? String((item as { subject_group?: unknown }).subject_group ?? "") || null
      : null;
    const isCore = item && typeof item === "object" && "is_core" in item
      ? Boolean((item as { is_core?: unknown }).is_core)
      : true;
    return [{ subject_name: name, subject_group: group, is_core: isCore, maximum_marks: "", marks_obtained: "", grade: null }];
  });
};

const normalizeSubjectName = (value: string) =>
  value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");

const qualifyingSubjectsForRoute = (
  routes: ApplicantApplicationForm["qualifying_routes"],
  routeId?: number | null,
): ApplicantQualificationSubject[] => {
  const route = routes?.find((item) => item.id === routeId);
  if (!route) return [];
  return route.subjects.map((subject) => ({
    subject_id: subject.subject_id,
    subject_code: subject.subject_code,
    subject_name: subject.subject_name,
    subject_group: null,
    is_core: subject.requirement_type === "required",
    maximum_marks: "",
    marks_obtained: "",
    grade: null,
  }));
};

const coreApplicantFieldKeys = new Set([
  "first_name",
  "firstname",
  "middle_name",
  "middlename",
  "last_name",
  "lastname",
  "full_name",
  "applicant_name",
  "name",
  "dob",
  "date_of_birth",
  "birth_date",
  "gender",
  "category",
  "nationality",
  "father_name",
  "mother_name",
  "guardian_name",
  "phone",
  "mobile",
  "mobile_number",
  "email",
  "address",
  "address_line",
  "correspondence_address",
  "city",
  "district",
  "state",
  "pin_code",
  "postal_code",
  "programme",
  "programme_id",
  "programme_code",
  "programme_name",
  "intake",
  "intake_id",
  "admission_intake",
  "academic_session",
  "qualification_level",
  "qualification_name",
  "board_university",
  "passing_year",
  "result_status",
  "marks_obtained",
  "maximum_marks",
  "percentage_or_cgpa",
  "subjects_stream",
]);
const normaliseFieldKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");
const isRepeatedCoreField = (field: ApplicantFormField) => {
  const key = normaliseFieldKey(field.field_key);
  const label = normaliseFieldKey(field.label);
  return [...coreApplicantFieldKeys].some((item) => {
    const normalised = normaliseFieldKey(item);
    return key === normalised || label === normalised;
  });
};
const isEditableField = (field: ApplicantFormField) => {
  // Some API deployments return MySQL's 0/1 instead of booleans. Only an
  // explicit false/0 disables a field; a missing flag keeps legacy behaviour.
  const value = field.is_applicant_editable as unknown;
  return (
    value === undefined ||
    value === null ||
    value === true ||
    value === 1 ||
    value === "1"
  );
};
const qualificationLevelLabels: Record<string, string> = {
  secondary: "Secondary / 10th",
  higher_secondary: "Higher Secondary / 12th",
  diploma: "Diploma",
  undergraduate: "Undergraduate",
  postgraduate: "Postgraduate",
  doctorate: "Doctorate",
  other: "Other",
};
const qualificationLevelLabel = (value: string) =>
  qualificationLevelLabels[value] ?? value.replaceAll("_", " ");

function DynamicField({
  field,
  value,
  onChange,
  disabled,
  document,
  onUpload,
}: {
  field: ApplicantFormField;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled: boolean;
  document?: ApplicantApplicationDocument;
  onUpload: (fieldKey: string, file: File) => Promise<void>;
}) {
  const id = `form-field-${field.id}`;
  const label = field.label.replace(/\s*\d+\s*$/, "").trim();
  const current = value == null ? "" : String(value);

  if (field.field_type === "file") {
    return (
      <OolaFormField label={label} htmlFor={id} required={field.is_required}>
        <input
          id={id}
          className="applicant-document-input"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff,.heic,.heif,.avif,application/pdf,image/jpeg,image/png,image/webp,image/gif,image/bmp,image/tiff,image/heic,image/heif,image/avif"
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onUpload(field.field_key, file);
            event.currentTarget.value = "";
          }}
        />
        <small className="applicant-document-upload-help">
          Accepted formats: PDF, JPG, JPEG, PNG, WEBP, GIF, BMP, TIFF and
          HEIC/HEIF. Maximum size: 10 MB.
        </small>
        {document && (
          <small className="applicant-document-uploaded">
            Uploaded: {document.original_filename} ·{" "}
            {document.verification_status}
            {document.review_notes
              ? ` · Reviewer: ${document.review_notes}`
              : ""}
          </small>
        )}
        {!document && field.is_required && (
          <small className="applicant-document-required">
            Required document — PDF, JPG or PNG, maximum 10 MB.
          </small>
        )}
        {field.help_text && <small>{field.help_text}</small>}
      </OolaFormField>
    );
  }

  if (field.field_type === "boolean") {
    return (
      <div className="applicant-dynamic-checkbox">
        <label htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            checked={
              value === true || value === 1 || value === "1" || value === "true"
            }
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span>
            {label}
            {field.is_required ? " *" : ""}
          </span>
        </label>
        {field.help_text && <small>{field.help_text}</small>}
      </div>
    );
  }

  if (
    ["select", "dropdown", "radio"].includes(field.field_type) &&
    field.options.length
  ) {
    return (
      <OolaFormField label={label} htmlFor={id} required={field.is_required}>
        <Select
          id={id}
          value={current}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          <option value="">Select</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        {field.help_text && <small>{field.help_text}</small>}
      </OolaFormField>
    );
  }

  const type =
    field.field_type === "date"
      ? "date"
      : field.field_type === "number"
        ? "number"
        : field.field_type === "email"
          ? "email"
          : "text";
  return (
    <OolaFormField label={label} htmlFor={id} required={field.is_required}>
      <OolaInput
        id={id}
        type={type}
        required={field.is_required}
        value={current}
        onChange={(e) =>
          onChange(
            type === "number"
              ? e.target.value === ""
                ? ""
                : Number(e.target.value)
              : e.target.value,
          )
        }
        disabled={disabled}
      />
      {field.help_text && <small>{field.help_text}</small>}
    </OolaFormField>
  );
}

export default function ApplicantApplicationEditorPage() {
  const { applicationId = "" } = useParams();
  const id = Number(applicationId);
  const navigate = useNavigate();
  const location = useLocation();
  const { applicant } = useApplicantAuth();
  const [application, setApplication] = useState<
    (ApplicantApplication & Record<string, unknown>) | null
  >(null);
  const [formData, setFormData] = useState<ApplicantApplicationForm | null>(
    null,
  );
  const [step, setStep] = useState<Step>(() => "documents");
  const [personal, setPersonal] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [qualifications, setQualifications] = useState<
    ApplicantQualification[]
  >([]);
  const [entranceExams, setEntranceExams] = useState<ApplicantEntranceExam[]>(
    [],
  );
  const [editingQualificationIndex, setEditingQualificationIndex] = useState<
    number | null
  >(null);
  const [documents, setDocuments] = useState<ApplicantApplicationDocument[]>(
    [],
  );
  const [clarifications, setClarifications] = useState<
    ApplicantClarification[]
  >([]);
  const [paymentHistory, setPaymentHistory] = useState<ApplicantPaymentOrder[]>(
    [],
  );
  const [clarificationResponses, setClarificationResponses] = useState<
    Record<number, string>
  >({});
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(() =>
    String(
      (location.state as { paymentNotice?: string } | null)?.paymentNotice ??
        "",
    ),
  );
  const editable = application?.status === "draft";

  const payApplicationFee = async () => {
    if (!application) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!(window as Window & { Razorpay?: unknown }).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("Unable to load Razorpay checkout."));
          document.body.appendChild(script);
        });
      }
      const order = await applicantApi.createApplicationPaymentOrder(id);
      type CheckoutResult = {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      };
      type CheckoutInstance = {
        open: () => void;
        on: (
          event: string,
          callback: (failure: { error?: { description?: string } }) => void,
        ) => void;
      };
      type CheckoutOptions = {
        key: string;
        amount: number;
        currency: string;
        name: string;
        description: string;
        order_id: string;
        handler: (result: CheckoutResult) => void;
        modal: { ondismiss: () => void };
        theme: { color: string };
      };
      const RazorpayCtor = (
        window as Window & {
          Razorpay?: new (options: CheckoutOptions) => CheckoutInstance;
        }
      ).Razorpay;
      if (!RazorpayCtor)
        throw new Error("Razorpay checkout did not initialise.");
      const checkout = new RazorpayCtor({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: order.name,
        description: order.description,
        order_id: order.order_id,
        theme: { color: "#e65a8a" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (result) => {
          try {
            await applicantApi.verifyApplicationPayment(id, {
              order_id: result.razorpay_order_id,
              payment_id: result.razorpay_payment_id,
              signature: result.razorpay_signature,
            });
            const [updatedApplication, payments] = await Promise.all([
              applicantApi.application(id),
              applicantApi.applicationPayments(id),
            ]);
            setApplication(updatedApplication);
            setPaymentHistory(payments);
            setMessage("Application fee payment verified successfully.");
          } catch (e) {
            setError(
              getApplicantApiError(
                e,
                "Payment verification is pending. Do not pay again until the transaction is checked.",
              ),
            );
          } finally {
            setBusy(false);
          }
        },
      });
      checkout.on("payment.failed", (failure) => {
        setError(
          failure.error?.description ??
            "Payment failed. The application fee remains unpaid.",
        );
        setBusy(false);
      });
      checkout.open();
    } catch (e) {
      setError(
        getApplicantApiError(e, "Unable to start application fee payment."),
      );
      setBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [app, details, payments] = await Promise.all([
          applicantApi.application(id),
          applicantApi.applicationForm(id),
          applicantApi.applicationPayments(id),
        ]);
        if (!active) return;
        setApplication(app);
        setFormData(details);
        setPaymentHistory(payments);
        setAnswers(details.answers ?? {});
        const loadedQualifications = details.qualifications ?? [];
        const configuredSubjects = configuredQualifyingSubjects(details.merit_criteria?.qualifying_subject_rules);
        const routes = details.qualifying_routes ?? [];
        const initialRoute = routes[0];
        setQualifications(
          loadedQualifications.length
            ? loadedQualifications.map((item) => {
                const matchingRoute = routes.find((route) => route.id === item.qualifying_route_id)
                  ?? routes.find((route) => route.qualification_level === item.qualification_level);
                if (item.subjects?.length) return { ...item, qualifying_route_id: matchingRoute?.id ?? item.qualifying_route_id };
                const routeSubjects = qualifyingSubjectsForRoute(routes, matchingRoute?.id);
                return {
                  ...item,
                  qualifying_route_id: matchingRoute?.id ?? item.qualifying_route_id,
                  subjects: routeSubjects.length ? routeSubjects : (item.qualification_level === "higher_secondary" ? configuredSubjects : []),
                };
              })
            : initialRoute
              ? [{
                  ...emptyQualification(),
                  qualification_level: initialRoute.qualification_level,
                  qualification_name: initialRoute.route_name,
                  stream_or_subjects: initialRoute.stream_or_discipline ?? "",
                  subjects: qualifyingSubjectsForRoute(routes, initialRoute.id),
                }]
              : [],
        );
        setEntranceExams(details.entrance_exams ?? []);
        setDocuments(details.documents ?? []);
        if (app.status !== "draft") {
          const requests = await applicantApi.clarifications(id);
          if (active) setClarifications(requests);
        }
        const keys = [
          "first_name",
          "middle_name",
          "last_name",
          "father_name",
          "mother_name",
          "dob",
          "gender",
          "category",
          "nationality",
          "phone",
          "address_line",
          "city",
          "state",
          "pin_code",
        ];
        const values: Record<string, string> = {};
        keys.forEach((key) => {
          values[key] = String(app[key] ?? "");
        });
        setPersonal(values);
      } catch (e) {
        if (active)
          setError(
            getApplicantApiError(
              e,
              "Unable to load the admission application.",
            ),
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const configuredSections = formData?.sections ?? [];
  const fieldsFor = (keys: string[], includeFiles = false) =>
    configuredSections
      .filter((section) => keys.includes(section.key))
      .flatMap((section) => section.fields)
      .filter((item) =>
        includeFiles
          ? item.field_type === "file" && isEditableField(item)
          : item.field_type !== "file" &&
            isEditableField(item) &&
            !isRepeatedCoreField(item),
      );
  const hasAnswer = (item: ApplicantFormField) =>
    answers[item.field_key] !== undefined &&
    answers[item.field_key] !== null &&
    answers[item.field_key] !== "";
  const personalExtraFields = fieldsFor([
    "personal",
    "guardian",
    "category",
    "programme",
  ]).filter((item) => item.is_required || hasAnswer(item));
  const contactExtraFields = fieldsFor(["contact"]).filter(
    (item) => item.is_required || hasAnswer(item),
  );
  // Qualification totals and subject marks are persisted in the dedicated
  // applicant qualification tables, not duplicate generic Form Builder answers.
  const academicExtraFields = fieldsFor(["experience", "research"]).filter(
    (item) => item.is_required || hasAnswer(item),
  );
  const documentFields = fieldsFor(
    configuredSections.map((section) => section.key),
    true,
  );
  const stepIndex = steps.findIndex((item) => item.key === step);
  const updatePersonal = (key: string, value: string) =>
    setPersonal((current) => ({ ...current, [key]: value }));
  const answersForSave = (
    sectionKeys?: string[],
    includeDeclaration = false,
  ): Record<string, unknown> => {
    const selectedSections = sectionKeys
      ? configuredSections.filter((section) =>
          sectionKeys.includes(section.key),
        )
      : configuredSections;
    const editableKeys = new Set(
      configuredSections.flatMap((section) =>
        section.fields
          .filter(
            (item) =>
              item.field_type !== "file" &&
              isEditableField(item),
          )
          .map((item) => item.field_key),
      ),
    );
    const selectedKeys = new Set(
      selectedSections.flatMap((section) =>
        section.fields
          .filter(
            (item) =>
              item.field_type !== "file" &&
              isEditableField(item),
          )
          .map((item) => item.field_key),
      ),
    );
    const result: Record<string, unknown> = Object.fromEntries(
      Object.entries(answers).filter(
        ([key]) =>
          editableKeys.has(key) && (!sectionKeys || selectedKeys.has(key)),
      ),
    );
    // Generic academic form fields describe the qualifying examination, while
    // the qualification list is displayed with the 10th record first.
    const firstQualification =
      qualifications.find((item) => item.qualification_level === "higher_secondary") ??
      qualifications.find((item) => item.qualification_level === "diploma") ??
      qualifications.find((item) => item.qualification_level !== "secondary") ??
      qualifications[0];
    const fullName = [
      personal.first_name,
      personal.middle_name,
      personal.last_name,
    ]
      .filter(Boolean)
      .join(" ");
    // Form fields are addressed by field_key, and institutions may use any of
    // the aliases below for the same core value. Map every known alias so a
    // required field is never left blank just because its key differs from the
    // base application column name.
    const mappedValues: Record<string, unknown> = {
      first_name: personal.first_name,
      middle_name: personal.middle_name,
      last_name: personal.last_name,
      full_name: fullName,
      applicant_name: fullName,
      name: fullName,
      dob: personal.dob,
      date_of_birth: personal.dob,
      birth_date: personal.dob,
      gender: personal.gender
        ?.toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, ""),
      category: personal.category?.toLowerCase(),
      nationality: personal.nationality,
      father_name: personal.father_name,
      mother_name: personal.mother_name,
      email: applicant?.email,
      phone: personal.phone,
      mobile: personal.phone,
      mobile_number: personal.phone,
      address: personal.address_line,
      address_line: personal.address_line,
      correspondence_address: personal.address_line,
      city: personal.city,
      state: personal.state,
      pin_code: personal.pin_code,
      postal_code: personal.pin_code,
      qualification_level: firstQualification?.qualification_level,
      qualification_name: firstQualification?.qualification_name,
      board_university: firstQualification?.board_or_university,
      board_or_university: firstQualification?.board_or_university,
      passing_year: firstQualification?.passing_year,
      result_status:
        firstQualification?.result_status === "awaiting_result"
          ? "awaited"
          : firstQualification?.result_status,
      marks_obtained: firstQualification?.marks_obtained,
      maximum_marks: firstQualification?.maximum_marks,
      percentage_or_cgpa:
        firstQualification?.percentage ?? firstQualification?.cgpa,
      subjects_stream: firstQualification?.stream_or_subjects,
    };
    selectedSections.forEach((section) =>
      section.fields.forEach((item) => {
        if (item.field_type === "file" || !isEditableField(item))
          return;
        if (
          Object.prototype.hasOwnProperty.call(mappedValues, item.field_key) &&
          mappedValues[item.field_key] !== undefined
        ) {
          result[item.field_key] = mappedValues[item.field_key];
        }
        if (
          includeDeclaration &&
          section.key === "declarations" &&
          item.field_type === "boolean"
        ) {
          result[item.field_key] = true;
        }
      }),
    );
    return result;
  };
  // Subject rows are kept when they have a name: the schema allows missing
  // maximum/obtained marks (for example when AI extraction reads only one of
  // them), and dropping those rows would lose subject-wise merit data.
  const qualificationsForSave = () =>
    qualifications.map((qualification) => ({
      ...qualification,
      subjects: (qualification.subjects ?? []).filter(
        (subject) => subject.subject_name.trim() !== "",
      ),
    }));
  const saveCurrent = async (event?: FormEvent): Promise<boolean> => {
    event?.preventDefault();
    if (!editable) return false;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (step === "personal" || step === "contact") {
        await applicantApi.updateApplication(id, personal);
        const sectionKeys =
          step === "personal"
            ? ["programme", "personal", "guardian", "category"]
            : ["contact"];
        const sectionAnswers = answersForSave(sectionKeys);
        if (Object.keys(sectionAnswers).length > 0)
          await applicantApi.saveApplicationAnswers(id, sectionAnswers);
      } else if (step === "academic") {
        await applicantApi.saveQualifications(id, qualificationsForSave());
        const entranceWeightage =
          formData?.merit_criteria?.entrance_weightage ?? 0;
        if (entranceWeightage > 0) {
          await applicantApi.saveEntranceExams(id, entranceExams.filter((exam) => exam.exam_name?.trim()));
        }
        const sectionAnswers = answersForSave(["experience", "research"]);
        if (Object.keys(sectionAnswers).length > 0)
          await applicantApi.saveApplicationAnswers(id, sectionAnswers);
      }
      setMessage("This section has been saved to your application draft.");
      return true;
    } catch (e) {
      setError(getApplicantApiError(e, "Unable to save this section."));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const uploadDocument = async (documentType: string, file: File) => {
    const previousDocument = documents.find(
      (document) => document.document_type === documentType,
    );
    const isReturnedReplacement = documents.some(
      (document) =>
        document.document_type === documentType &&
        document.verification_status === "returned",
    );
    if (!editable && !isReturnedReplacement) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("Each document must be 10 MB or smaller.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const uploaded = await applicantApi.uploadApplicationDocument(
        id,
        documentType,
        file,
      );

      // Confirm the upload is persisted by re-reading the application from the
      // API. Do not rely only on the optimistic upload response/local component
      // state: final submission validates the database document record.
      const refreshedForm = await applicantApi.applicationForm(id);
      const persistedDocument = (refreshedForm.documents ?? []).find(
        (item) => item.id === uploaded.id &&
          item.document_type === documentType,
      );
      if (!persistedDocument) {
        throw new Error(
          "The upload response was received, but the document was not found when the application was reloaded. Please retry the upload.",
        );
      }

      setFormData(refreshedForm);
      setDocuments(refreshedForm.documents ?? []);
      // A draft re-upload replaces the previous document row. Keep any saved
      // entrance exam pointing at the replacement, matching the API which
      // re-points the stored scorecard reference inside the upload transaction.
      if (previousDocument) {
        setEntranceExams((current) =>
          current.map((exam) =>
            exam.scorecard_document_id === previousDocument.id
              ? { ...exam, scorecard_document_id: uploaded.id }
              : exam,
          ),
        );
      }
      const extractionTypes = new Set([
        "marksheet_10th",
        "marksheet_12th",
        "entrance_scorecard",
        "category_certificate",
      ]);
      if (editable && extractionTypes.has(documentType)) {
        try {
          const extracted = await applicantApi.extractApplicationDocument(
            id,
            uploaded.id,
          );
          const personalSuggestions: Record<string, string> = {};
          (
            [
              "first_name",
              "middle_name",
              "last_name",
              "father_name",
              "mother_name",
            ] as const
          ).forEach((key) => {
            const value = extracted[key];
            if (value) personalSuggestions[key] = value;
          });
          if (extracted.date_of_birth)
            personalSuggestions.dob = extracted.date_of_birth;
          if (extracted.category) {
            const category = extracted.category.toLowerCase();
            const normalized = category.includes("scheduled caste")
              ? "SC"
              : category.includes("scheduled tribe")
                ? "ST"
                : category.includes("other backward")
                  ? "OBC"
                  : category.includes("economically weaker")
                    ? "EWS"
                    : ["general", "obc", "sc", "st", "ews"].includes(category)
                      ? category.toUpperCase()
                      : "Other";
            personalSuggestions.category = normalized;
          }
          if (Object.keys(personalSuggestions).length) {
            const updatedPersonal = { ...personal, ...personalSuggestions };
            setPersonal(updatedPersonal);
            try {
              await applicantApi.updateApplication(id, updatedPersonal);
            } catch (saveError) {
              // Don't block the user if save fails - data is in local state
              console.error("Failed to save extracted personal data:", saveError);
            }
          }

          if (documentType === "entrance_scorecard" && extracted.exam_name?.trim()) {
            const extractedExam: ApplicantEntranceExam = {
              exam_name: extracted.exam_name.trim(),
              exam_year: extracted.exam_year ?? null,
              registration_number: extracted.registration_number ?? null,
              roll_number: extracted.roll_number ?? null,
              paper_or_subject: extracted.paper_or_subject ?? null,
              score: extracted.score ?? null,
              maximum_score: extracted.maximum_score ?? null,
              score_percentage: extracted.score_percentage ?? null,
              percentile: extracted.percentile ?? null,
              rank: extracted.rank ?? null,
              scorecard_document_id: uploaded.id,
            };
            // Save to backend immediately
            try {
              await applicantApi.saveEntranceExams(id, [extractedExam]);
            } catch (saveError) {
              console.error("Failed to save extracted entrance exam:", saveError);
            }
            setEntranceExams((current) => {
              const existingIndex = current.findIndex(
                (exam) =>
                  exam.scorecard_document_id === uploaded.id ||
                  (exam.exam_name &&
                    extractedExam.exam_name &&
                    exam.exam_name.toLowerCase() ===
                      extractedExam.exam_name.toLowerCase()),
              );
              if (existingIndex < 0) return [...current, extractedExam];
              return current.map((exam, index) =>
                index === existingIndex
                  ? { ...exam, ...extractedExam, id: exam.id }
                  : exam,
              );
            });
          }
          const level =
            documentType === "marksheet_10th"
              ? "secondary"
              : documentType === "marksheet_12th"
                ? (() => {
                    const extractedLabel = `${extracted.qualification_name ?? ""} ${extracted.stream_or_subjects ?? ""}`.toLowerCase();
                    const diplomaRoute = formData?.qualifying_routes?.find((route) => route.qualification_level === "diploma");
                    if (diplomaRoute && /diploma|polytechnic|engineering diploma/.test(extractedLabel)) return "diploma";
                    return formData?.qualifying_routes?.some((route) => route.qualification_level === "higher_secondary")
                      ? "higher_secondary"
                      : diplomaRoute?.qualification_level ?? "higher_secondary";
                  })()
                : null;
          if (level) {
            const extractedLabel = `${extracted.qualification_name ?? ""} ${extracted.stream_or_subjects ?? ""}`.toLowerCase();
            const matchedRoute = formData?.qualifying_routes?.find((route) =>
              route.qualification_level === level &&
              ((route.qualification_level === "diploma" && /diploma|polytechnic|engineering diploma/.test(extractedLabel)) ||
                route.qualification_level !== "diploma"),
            ) ?? formData?.qualifying_routes?.find((route) => route.qualification_level === level);
            const routeSubjects = qualifyingSubjectsForRoute(formData?.qualifying_routes, matchedRoute?.id);
            const configuredSubjects = routeSubjects.length
              ? routeSubjects
              : configuredQualifyingSubjects(formData?.merit_criteria?.qualifying_subject_rules);
            const extractedSubjects: ApplicantQualificationSubject[] = (extracted.subjects ?? [])
              .filter((subject) => Boolean(subject.subject_name?.trim()))
              .map((subject) => {
                const configured = configuredSubjects.find(
                  (item) => normalizeSubjectName(item.subject_name) === normalizeSubjectName(subject.subject_name),
                );
                return {
                  subject_id: configured?.subject_id ?? null,
                  subject_code: configured?.subject_code ?? null,
                  subject_name: configured?.subject_name ?? subject.subject_name,
                  subject_group: configured?.subject_group ?? null,
                  maximum_marks: subject.maximum_marks ?? "",
                  marks_obtained: subject.marks_obtained ?? "",
                  grade: subject.grade ?? null,
                  is_core: configured?.is_core ?? true,
                };
              });
            const subjectRows: ApplicantQualificationSubject[] = [
              ...configuredSubjects.map((configured) => {
                const extractedMatch = extractedSubjects.find(
                  (item) => normalizeSubjectName(item.subject_name) === normalizeSubjectName(configured.subject_name),
                );
                return extractedMatch ? { ...configured, ...extractedMatch } : configured;
              }),
              ...extractedSubjects.filter(
                (item) => !configuredSubjects.some(
                  (configured) => configured.subject_name.trim().toLowerCase() === item.subject_name.trim().toLowerCase(),
                ),
              ),
            ];
            const qualification: ApplicantQualification = {
              qualification_level: level,
              qualification_name:
                extracted.qualification_name ||
                (level === "secondary"
                  ? "Secondary / 10th"
                  : "Higher Secondary / 12th"),
              board_or_university: extracted.board_or_university ?? "",
              institution_name: extracted.institution_name ?? "",
              passing_year: extracted.passing_year ?? null,
              result_status: extracted.result_status || "passed",
              roll_number: extracted.roll_number ?? "",
              maximum_marks: extracted.maximum_marks ?? null,
              marks_obtained: extracted.marks_obtained ?? null,
              percentage: extracted.percentage ?? null,
              stream_or_subjects:
                extracted.stream_or_subjects ??
                subjectRows.map((subject) => subject.subject_name).join(", "),
              subjects: subjectRows,
            };
            setQualifications((current) => {
              const existingIndex = current.findIndex(
                (item) => item.qualification_level === level,
              );
              const next =
                existingIndex < 0
                  ? [...current, qualification]
                  : current.map((item, index) =>
                      index === existingIndex
                        ? { ...item, ...qualification, id: item.id }
                        : item,
                    );
              return next.sort(
                (a, b) =>
                  (a.qualification_level === "secondary" ? 0 : 1) -
                  (b.qualification_level === "secondary" ? 0 : 1),
              );
            });
          }
          setMessage(
            `${uploaded.original_filename} uploaded. AI suggestions are ready; verify them in Personal and Academic before saving.`,
          );
        } catch (extractionError) {
          setMessage(
            `${uploaded.original_filename} uploaded. AI extraction was unavailable; please enter the details manually.`,
          );
          setError(
            getApplicantApiError(
              extractionError,
              "AI extraction could not read this document.",
            ),
          );
        }
      } else {
        setMessage(`${uploaded.original_filename} uploaded successfully.`);
      }
    } catch (uploadError) {
      setError(
        getApplicantApiError(uploadError, "Unable to upload this document."),
      );
    } finally {
      setBusy(false);
    }
  };

  const renderFields = (fields: ApplicantFormField[]) =>
    fields.map((item) => (
      <DynamicField
        key={item.id}
        field={item}
        value={answers[item.field_key]}
        disabled={
          (!editable &&
            documents.find(
              (document) => document.document_type === item.field_key,
            )?.verification_status !== "returned") ||
          busy
        }
        document={documents.find(
          (document) => document.document_type === item.field_key,
        )}
        onUpload={uploadDocument}
        onChange={(value) =>
          setAnswers((current) => ({ ...current, [item.field_key]: value }))
        }
      />
    ));
  const submitClarificationResponse = async (clarificationId: number) => {
    const response = (clarificationResponses[clarificationId] ?? "").trim();
    if (response.length < 2) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await applicantApi.respondToClarification(id, clarificationId, response);
      setClarificationResponses((current) => ({
        ...current,
        [clarificationId]: "",
      }));
      setClarifications(await applicantApi.clarifications(id));
      setMessage("Your clarification response has been submitted.");
    } catch (requestError) {
      setError(
        getApplicantApiError(
          requestError,
          "Unable to submit your clarification response.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const submitApplication = async () => {
    if (!editable || !declarationAccepted) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      // Persist every section before submission. AI extraction fills the
      // Personal and Academic tabs in memory; submitting from Review without
      // revisiting those tabs must not silently discard the extracted values,
      // because the submit API validates the saved qualification,
      // entrance-exam and document records.
      await applicantApi.updateApplication(id, personal);
      await applicantApi.saveQualifications(id, qualificationsForSave());
      await applicantApi.saveEntranceExams(id, entranceExams.filter((exam) => exam.exam_name?.trim()));
      const finalAnswers = answersForSave(undefined, true);
      if (Object.keys(finalAnswers).length > 0) {
        await applicantApi.saveApplicationAnswers(id, finalAnswers);
      }
      const result = await applicantApi.submitApplication(id);
      // Navigate only after the API confirms successful submission.
      navigate("/applicant/applications", {
        replace: true,
        state: {
          successMessage: `${result.message} Application number: ${result.application.application_number}.`,
        },
      });
    } catch (submitError) {
      setError(
        getApplicantApiError(
          submitError,
          "Unable to submit your application. Please review the required information and try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const move = async (next: Step) => {
    if (!editable) {
      setStep(next);
      return;
    }
    if (await saveCurrent()) setStep(next);
  };
  const updateQualification = (
    index: number,
    key: keyof ApplicantQualification,
    value: string,
  ) =>
    setQualifications((current) =>
      current.map((item, i) => {
        if (i !== index) return item;
        if (key === "qualifying_route_id") {
          const selectedRoute = formData?.qualifying_routes?.find((route) => route.id === Number(value));
          const routeSubjects = qualifyingSubjectsForRoute(formData?.qualifying_routes, selectedRoute?.id);
          return {
            ...item,
            qualifying_route_id: selectedRoute?.id ?? null,
            qualification_level: selectedRoute?.qualification_level ?? item.qualification_level,
            qualification_name: selectedRoute?.route_name ?? item.qualification_name,
            stream_or_subjects: selectedRoute?.stream_or_discipline ?? item.stream_or_subjects,
            subjects: routeSubjects.length ? routeSubjects : item.subjects,
          };
        }
        if (key === "qualification_level") {
          const selectedRoute = formData?.qualifying_routes?.find((route) => route.qualification_level === value);
          const routeSubjects = qualifyingSubjectsForRoute(formData?.qualifying_routes, selectedRoute?.id);
          return {
            ...item,
            [key]: value,
            qualifying_route_id: selectedRoute?.id ?? null,
            qualification_name: selectedRoute?.route_name ?? item.qualification_name,
            stream_or_subjects: selectedRoute?.stream_or_discipline ?? item.stream_or_subjects,
            subjects: routeSubjects.length ? routeSubjects : item.subjects,
          };
        }
        return { ...item, [key]: value };
      }),
    );
  const updateQualificationSubject = (
    qualificationIndex: number,
    subjectIndex: number,
    key: keyof ApplicantQualificationSubject,
    value: string | boolean,
  ) =>
    setQualifications((current) =>
      current.map((qualification, index) => {
        if (index !== qualificationIndex) return qualification;
        const subjects = [...(qualification.subjects ?? [])];
        subjects[subjectIndex] = { ...subjects[subjectIndex], [key]: value };
        return { ...qualification, subjects };
      }),
    );
  const field = (key: string, label: string, type = "text") => (
    <OolaFormField key={key} label={label} htmlFor={key}>
      <OolaInput
        id={key}
        type={type}
        value={personal[key] ?? ""}
        onChange={(e) => updatePersonal(key, e.target.value)}
        disabled={!editable}
      />
    </OolaFormField>
  );

  if (loading)
    return <LoadingState message="Loading admission application..." />;
  if (!application || !formData)
    return (
      <div className="applicant-page">
        <OolaAlert role="alert" variant="error">{error || "Application not found."}</OolaAlert>
      </div>
    );
  return (
    <div className="applicant-page applicant-application-form-page">
      {!editable && (
        <OolaAlert role="alert" variant="warning">
          This application is no longer a draft and cannot be edited.
        </OolaAlert>
      )}
      {error && <OolaAlert role="alert" variant="error">{error}</OolaAlert>}
      {message && <OolaAlert role="alert" variant="success">{message}</OolaAlert>}
      <Card>
        <div className="applicant-form-identity">
          <span className="public-portal-eyebrow">
            Application {application.application_number}
          </span>
          <span className={`applicant-status ${application.status}`}>
            {application.status.replaceAll("_", " ")}
          </span>
        </div>
        <div className="applicant-form-progress">
          <div>
            <strong>Admission application</strong>
            <span>
              Step {stepIndex + 1} of {steps.length}
            </span>
          </div>
          <div className="applicant-form-progress-track">
            <span
              className={`applicant-form-progress-fill applicant-form-progress-step-${stepIndex + 1}`}
            />
          </div>
        </div>
        <nav className="applicant-form-steps" aria-label="Application sections">
          {steps.map((item, index) => (
            <button
              type="button"
              key={item.key}
              aria-current={step === item.key ? "step" : undefined}
              aria-label={`${item.title}${index < stepIndex ? ", completed" : step === item.key ? ", current step" : ""}`}
              className={
                step === item.key
                  ? "active"
                  : index < stepIndex
                    ? "complete"
                    : ""
              }
              onClick={() => void move(item.key)}
            >
              <span>{index + 1}</span>
              <strong>{item.title}</strong>
            </button>
          ))}
        </nav>
        <form className="applicant-editor-form" onSubmit={saveCurrent}>
          {step === "programme" && (
            <>
              <h2>Programme and admission details</h2>
              <p>
                Review the programme and intake selected for this application.
                Contact the admissions office if any displayed detail appears
                incorrect.
              </p>
              <div className="applicant-programme-summary">
                <div>
                  <span>University / institution</span>
                  <strong>
                    {applicant?.institution?.name || "Your institution"}
                  </strong>
                </div>
                <div>
                  <span>Programme</span>
                  <strong>{application.programme || "Not available"}</strong>
                </div>
                <div>
                  <span>Programme code</span>
                  <strong>{application.programme_code || "—"}</strong>
                </div>
                <div>
                  <span>Admission</span>
                  <strong>{application.intake || "—"}</strong>
                </div>
                <div>
                  <span>Academic session</span>
                  <strong>{application.academic_session || "—"}</strong>
                </div>
              </div>
            </>
          )}
          {step === "personal" && (
            <>
              <div className="applicant-step-heading">
                <div>
                  <h2>Personal details</h2>
                  <p>Enter your details as shown on your official documents.</p>
                </div>
              </div>
              <div className="applicant-form-grid">
                {field("first_name", "First name")}
                {field("middle_name", "Middle name")}
                {field("last_name", "Last name")}
                {field("dob", "Date of birth", "date")}
                <OolaFormField label="Gender" htmlFor="gender">
                  <Select
                    id="gender"
                    value={personal.gender ?? ""}
                    onChange={(e) => updatePersonal("gender", e.target.value)}
                    disabled={!editable}
                  >
                    <option value="">Select</option>
                    {["Female", "Male", "Other", "Prefer not to say"].map(
                      (v) => (
                        <option key={v}>{v}</option>
                      ),
                    )}
                  </Select>
                </OolaFormField>
                <OolaFormField label="Category" htmlFor="category">
                  <Select
                    id="category"
                    value={personal.category || "General"}
                    onChange={(e) => updatePersonal("category", e.target.value)}
                    disabled={!editable}
                  >
                    {["General", "OBC", "SC", "ST", "EWS", "Other"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </OolaFormField>
                {field("nationality", "Nationality")}
                {field("father_name", "Father's / guardian's name")}
                {field("mother_name", "Mother's name")}
              </div>
              {personalExtraFields.length > 0 && (
                <section className="applicant-custom-section">
                  <div className="applicant-extra-fields-grid">
                    {renderFields(personalExtraFields)}
                  </div>
                </section>
              )}
            </>
          )}
          {step === "contact" && (
            <>
              <div className="applicant-step-heading">
                <div>
                  <h2>Contact details</h2>
                  <p>Provide your mobile number and correspondence address.</p>
                </div>
              </div>
              <div className="applicant-form-grid">
                <OolaFormField label="Email address" htmlFor="applicant-email">
                  <OolaInput
                    id="applicant-email"
                    type="email"
                    value={applicant?.email ?? ""}
                    disabled
                  />
                </OolaFormField>
                {field("phone", "Mobile number")}
                {field("address_line", "Correspondence address")}
                {field("city", "City")}
                {field("state", "State")}
                {field("pin_code", "PIN / postal code")}
              </div>
              {contactExtraFields.length > 0 && (
                <section className="applicant-custom-section">
                  <div className="applicant-extra-fields-grid">
                    {renderFields(contactExtraFields)}
                  </div>
                </section>
              )}
            </>
          )}
          {step === "academic" && (
            <>
              <div className="applicant-step-heading">
                <div>
                  <h2>Academic qualifications</h2>
                  <p>
                    Add your educational qualifications, starting with your most
                    recent qualification.
                  </p>
                </div>
                {editable && (
                  <Button
                    type="button"
                    variant="primary"
                    disabled={editingQualificationIndex !== null}
                    onClick={() => {
                      const nextIndex = qualifications.length;
                      setQualifications((current) => [
                        ...current,
                        emptyQualification(),
                      ]);
                      setEditingQualificationIndex(nextIndex);
                    }}
                  >
                    Add qualification
                  </Button>
                )}
              </div>
              {qualifications.length === 0 &&
                editingQualificationIndex === null && (
                  <div className="applicant-step-empty">
                    <strong>No qualifications added yet</strong>
                    <span>
                      Add your latest school, college or university
                      qualification to continue.
                    </span>
                  </div>
                )}
              {qualifications.map((item, index) => (
                <section
                  className={`applicant-qualification-card${editingQualificationIndex === index ? " is-editing" : ""}`}
                  key={item.id ?? `new-${index}`}
                >
                  <div className="applicant-qualification-heading">
                    <div>
                      <strong>
                        {qualificationLevelLabel(item.qualification_level) ||
                          `Qualification ${index + 1}`}
                      </strong>
                      <small>
                        {item.qualification_name ||
                          "Qualification details not completed"}
                        {item.passing_year ? ` · ${item.passing_year}` : ""}
                      </small>
                    </div>
                    <div className="applicant-qualification-actions">
                      {editingQualificationIndex === index ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            if (!item.id && !item.qualification_name.trim())
                              setQualifications((current) =>
                                current.filter((_, i) => i !== index),
                              );
                            setEditingQualificationIndex(null);
                          }}
                        >
                          Cancel
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={
                            !editable || editingQualificationIndex !== null
                          }
                          onClick={() => setEditingQualificationIndex(index)}
                        >
                          Edit
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={
                          !editable ||
                          (editingQualificationIndex !== null &&
                            editingQualificationIndex !== index)
                        }
                        onClick={() => {
                          setQualifications((current) =>
                            current.filter((_, i) => i !== index),
                          );
                          if (editingQualificationIndex === index)
                            setEditingQualificationIndex(null);
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  {editingQualificationIndex === index && (
                    <div className="applicant-form-grid applicant-qualification-fields">
                      <OolaFormField
                        label="Qualification level"
                        htmlFor={`level-${index}`}
                      >
                        <Select
                          id={`level-${index}`}
                          value={item.qualification_level}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "qualification_level",
                              e.target.value,
                            )
                          }
                        >
                          {[
                            ["secondary", "Secondary / 10th"],
                            ["higher_secondary", "Higher Secondary / 12th"],
                            ["diploma", "Diploma"],
                            ["undergraduate", "Undergraduate"],
                            ["postgraduate", "Postgraduate"],
                            ["doctorate", "Doctorate"],
                            ["other", "Other"],
                          ].map(([v, l]) => (
                            <option key={v} value={v}>
                              {l}
                            </option>
                          ))}
                        </Select>
                      </OolaFormField>
                      {formData?.qualifying_routes?.length ? (
                        <OolaFormField label="Qualifying admission route" htmlFor={`qualifying-route-${index}`}>
                          <Select
                            id={`qualifying-route-${index}`}
                            value={item.qualifying_route_id ? String(item.qualifying_route_id) : ""}
                            disabled={!editable}
                            onChange={(e) => updateQualification(index, "qualifying_route_id", e.target.value)}
                          >
                            <option value="">Select applicable route</option>
                            {formData.qualifying_routes.map((route) => (
                              <option key={route.id} value={route.id}>
                                {route.route_name} · {route.entry_type === "lateral_entry" ? "Lateral entry" : "Regular entry"}
                              </option>
                            ))}
                          </Select>
                        </OolaFormField>
                      ) : null}
                      <OolaFormField
                        label="Qualification / examination"
                        htmlFor={`name-${index}`}
                      >
                        <OolaInput
                          id={`name-${index}`}
                          value={item.qualification_name}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "qualification_name",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Board / University"
                        htmlFor={`board-${index}`}
                      >
                        <OolaInput
                          id={`board-${index}`}
                          value={item.board_or_university ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "board_or_university",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="School / College"
                        htmlFor={`institution-${index}`}
                      >
                        <OolaInput
                          id={`institution-${index}`}
                          value={item.institution_name ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "institution_name",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField label="Passing year" htmlFor={`year-${index}`}>
                        <OolaInput
                          id={`year-${index}`}
                          type="number"
                          value={item.passing_year ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "passing_year",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Result status"
                        htmlFor={`result-${index}`}
                      >
                        <Select
                          id={`result-${index}`}
                          value={item.result_status ?? "passed"}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "result_status",
                              e.target.value,
                            )
                          }
                        >
                          {[
                            ["passed", "Passed"],
                            ["appearing", "Appearing"],
                            ["awaiting_result", "Awaiting result"],
                            ["failed", "Failed"],
                          ].map(([v, l]) => (
                            <option key={v} value={v}>
                              {l}
                            </option>
                          ))}
                        </Select>
                      </OolaFormField>
                      <OolaFormField
                        label="Total maximum marks"
                        htmlFor={`maximum-marks-${index}`}
                      >
                        <OolaInput
                          id={`maximum-marks-${index}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.maximum_marks ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "maximum_marks",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Total marks obtained"
                        htmlFor={`marks-obtained-${index}`}
                      >
                        <OolaInput
                          id={`marks-obtained-${index}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.marks_obtained ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "marks_obtained",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Percentage"
                        htmlFor={`percentage-${index}`}
                      >
                        <OolaInput
                          id={`percentage-${index}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          inputMode="decimal"
                          value={item.percentage ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "percentage",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="CGPA"
                        htmlFor={`cgpa-${index}`}
                        hint="Use a 10-point scale (0–10). If your result is expressed only as a percentage, enter it in Percentage and leave CGPA blank."
                      >
                        <OolaInput
                          id={`cgpa-${index}`}
                          type="number"
                          min="0"
                          max="10"
                          step="0.01"
                          inputMode="decimal"
                          value={item.cgpa ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(index, "cgpa", e.target.value)
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Stream / subjects"
                        htmlFor={`subjects-${index}`}
                      >
                        <OolaInput
                          id={`subjects-${index}`}
                          value={item.stream_or_subjects ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateQualification(
                              index,
                              "stream_or_subjects",
                              e.target.value,
                            )
                          }
                        />
                      </OolaFormField>
                      <section className="applicant-qualification-subjects">
                        <div className="applicant-step-heading">
                          <div>
                            <h3>Subject-wise marks</h3>
                            <p>
                              Enter marks exactly as shown on the marksheet.
                              English and other tie-break subjects are captured
                              separately.
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={!editable}
                            onClick={() =>
                              setQualifications((current) =>
                                current.map((qualification, i) =>
                                  i === index
                                    ? {
                                        ...qualification,
                                        subjects: [
                                          ...(qualification.subjects ?? []),
                                          {
                                            subject_name: "",
                                            maximum_marks: 100,
                                            marks_obtained: 0,
                                            is_core: true,
                                          },
                                        ],
                                      }
                                    : qualification,
                                ),
                              )
                            }
                          >
                            Add subject
                          </Button>
                        </div>
                        {(item.subjects ?? []).map((subject, subjectIndex) => (
                          <div
                            className="applicant-form-grid"
                            key={`${subject.id ?? "new"}-${subjectIndex}`}
                          >
                            <OolaFormField
                              label="Subject"
                              htmlFor={`subject-name-${index}-${subjectIndex}`}
                            >
                              <OolaInput
                                id={`subject-name-${index}-${subjectIndex}`}
                                value={subject.subject_name}
                                disabled={!editable}
                                onChange={(e) =>
                                  updateQualificationSubject(
                                    index,
                                    subjectIndex,
                                    "subject_name",
                                    e.target.value,
                                  )
                                }
                              />
                            </OolaFormField>
                            <OolaFormField
                              label="Maximum marks"
                              htmlFor={`subject-max-${index}-${subjectIndex}`}
                            >
                              <OolaInput
                                id={`subject-max-${index}-${subjectIndex}`}
                                type="number"
                                min="0"
                                value={subject.maximum_marks ?? ""}
                                disabled={!editable}
                                onChange={(e) =>
                                  updateQualificationSubject(
                                    index,
                                    subjectIndex,
                                    "maximum_marks",
                                    e.target.value,
                                  )
                                }
                              />
                            </OolaFormField>
                            <OolaFormField
                              label="Marks obtained"
                              htmlFor={`subject-obtained-${index}-${subjectIndex}`}
                            >
                              <OolaInput
                                id={`subject-obtained-${index}-${subjectIndex}`}
                                type="number"
                                min="0"
                                value={subject.marks_obtained ?? ""}
                                disabled={!editable}
                                onChange={(e) =>
                                  updateQualificationSubject(
                                    index,
                                    subjectIndex,
                                    "marks_obtained",
                                    e.target.value,
                                  )
                                }
                              />
                            </OolaFormField>
                            <OolaFormField
                              label="Grade (if applicable)"
                              htmlFor={`subject-grade-${index}-${subjectIndex}`}
                            >
                              <OolaInput
                                id={`subject-grade-${index}-${subjectIndex}`}
                                value={subject.grade ?? ""}
                                disabled={!editable}
                                onChange={(e) =>
                                  updateQualificationSubject(
                                    index,
                                    subjectIndex,
                                    "grade",
                                    e.target.value,
                                  )
                                }
                              />
                            </OolaFormField>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={!editable}
                              onClick={() =>
                                setQualifications((current) =>
                                  current.map((qualification, i) =>
                                    i === index
                                      ? {
                                          ...qualification,
                                          subjects: (
                                            qualification.subjects ?? []
                                          ).filter(
                                            (_, j) => j !== subjectIndex,
                                          ),
                                        }
                                      : qualification,
                                  ),
                                )
                              }
                            >
                              Remove subject
                            </Button>
                          </div>
                        ))}
                      </section>
                      <div className="applicant-qualification-save">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setEditingQualificationIndex(null)}
                        >
                          Done
                        </Button>
                      </div>
                    </div>
                  )}
                </section>
              ))}
              {formData.merit_criteria?.is_configured &&
                (formData.merit_criteria.entrance_weightage ?? 0) > 0 && (
                <section className="applicant-custom-section">
                  <div className="applicant-step-heading">
                    <div>
                      <h3>Entrance examination results</h3>
                      <p>
                        These details are saved separately for eligibility and
                        merit preparation. Check every value against the uploaded
                        scorecard.
                        {formData.merit_criteria?.is_configured &&
                        (formData.merit_criteria.entrance_weightage ?? 0) > 0
                          ? ` An entrance result is required by this intake's saved merit criteria (${formData.merit_criteria.entrance_weightage}% entrance weightage).`
                          : ""}
                      </p>
                    </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!editable}
                    onClick={() =>
                      setEntranceExams((current) => [
                        ...current,
                        { exam_name: "" },
                      ])
                    }
                  >
                    Add entrance exam
                  </Button>
                </div>
                {entranceExams.length === 0 && (
                  <div className="applicant-step-empty">
                    <strong>No entrance examination details added</strong>
                    <span>
                      Upload an entrance scorecard in Documents or add the
                      details manually if applicable.
                    </span>
                  </div>
                )}
                {entranceExams.map((exam, index) => (
                  <div
                    className="applicant-form-grid"
                    key={exam.id ?? `entrance-${index}`}
                  >
                    <OolaFormField
                      label="Examination name"
                      htmlFor={`entrance-name-${index}`}
                    >
                      <OolaInput
                        id={`entrance-name-${index}`}
                        value={exam.exam_name}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, exam_name: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Examination year"
                      htmlFor={`entrance-year-${index}`}
                    >
                      <OolaInput
                        id={`entrance-year-${index}`}
                        value={exam.exam_year ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, exam_year: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Registration number"
                      htmlFor={`entrance-reg-${index}`}
                    >
                      <OolaInput
                        id={`entrance-reg-${index}`}
                        value={exam.registration_number ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    registration_number: e.target.value,
                                  }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Roll number"
                      htmlFor={`entrance-roll-${index}`}
                    >
                      <OolaInput
                        id={`entrance-roll-${index}`}
                        value={exam.roll_number ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, roll_number: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Score"
                      htmlFor={`entrance-score-${index}`}
                    >
                      <OolaInput
                        id={`entrance-score-${index}`}
                        type="number"
                        min="0"
                        step="0.001"
                        value={exam.score ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, score: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Maximum score"
                      htmlFor={`entrance-max-${index}`}
                    >
                      <OolaInput
                        id={`entrance-max-${index}`}
                        type="number"
                        min="0"
                        step="0.001"
                        value={exam.maximum_score ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, maximum_score: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Percentile"
                      htmlFor={`entrance-percentile-${index}`}
                    >
                      <OolaInput
                        id={`entrance-percentile-${index}`}
                        type="number"
                        min="0"
                        max="100"
                        step="0.001"
                        value={exam.percentile ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, percentile: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <OolaFormField label="Rank" htmlFor={`entrance-rank-${index}`}>
                      <OolaInput
                        id={`entrance-rank-${index}`}
                        type="number"
                        min="1"
                        step="1"
                        value={exam.rank ?? ""}
                        disabled={!editable}
                        onChange={(e) =>
                          setEntranceExams((current) =>
                            current.map((row, i) =>
                              i === index
                                ? { ...row, rank: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </OolaFormField>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={!editable}
                      onClick={() =>
                        setEntranceExams((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                    >
                      Remove examination
                    </Button>
                  </div>
                ))}
              </section>
              )}
              {academicExtraFields.length > 0 && (
                <section className="applicant-custom-section">
                  <h3>Other academic details</h3>
                  <div className="applicant-form-grid">
                    {renderFields(academicExtraFields)}
                  </div>
                </section>
              )}
            </>
          )}
          {step === "documents" && (
            <>
              <div className="applicant-step-heading">
                <div>
                  <h2>Upload your documents first</h2>
                  <p>
                    Upload your 10th and 12th marksheets, entrance examination
                    scorecard (if applicable), and category certificate. These
                    documents will be used to prepare your application details.
                    Review and correct extracted information in the following
                    sections before saving.
                  </p>
                </div>
              </div>
              {documentFields.length === 0 ? (
                <div className="applicant-step-empty">
                  <strong>No documents are required</strong>
                  <span>You can continue to review your application.</span>
                </div>
              ) : (
                <div className="applicant-documents-grid">
                  {renderFields(documentFields)}
                </div>
              )}
            </>
          )}
          {step === "payment" && (
            <section className="applicant-payment-workspace">
              <div className="applicant-step-heading">
                <div>
                  <h2>Application payments</h2>
                  <p>
                    Review the charges applicable to this application, complete
                    payment securely, and track every recorded transaction.
                  </p>
                </div>
              </div>
              <div className="applicant-payment-card">
                <div className="applicant-payment-card-heading">
                  <div>
                    <span className="applicant-payment-eyebrow">
                      PAYMENT TYPE
                    </span>
                    <h3>Application fee</h3>
                    <p>
                      One-time fee for processing your admission application.
                    </p>
                  </div>
                  <span
                    className={`applicant-payment-status ${application.application_fee_paid ? "is-paid" : "is-pending"}`}
                  >
                    {application.application_fee_paid
                      ? "Paid · Verified"
                      : "Payment pending"}
                  </span>
                </div>
                <div className="applicant-payment-amount">
                  <span>Amount payable</span>
                  <strong>
                    ₹
                    {Number(application.application_fee ?? 0).toLocaleString(
                      "en-IN",
                      { minimumFractionDigits: 2, maximumFractionDigits: 2 },
                    )}
                  </strong>
                </div>
                {Number(application.application_fee ?? 0) <= 0 ? (
                  <OolaAlert role="alert" variant="success">
                    No application fee is payable for this admission intake.
                  </OolaAlert>
                ) : application.application_fee_paid ? (
                  <OolaAlert role="alert" variant="success">
                    Your application fee has been successfully verified by the
                    institution's payment server.
                  </OolaAlert>
                ) : (
                  <>
                    <OolaAlert role="alert" variant="warning">
                      Payment must be completed and verified before you can
                      submit your application.
                    </OolaAlert>
                    {editable && (
                      <Button
                        type="button"
                        onClick={() => void payApplicationFee()}
                        loading={busy}
                      >
                        Pay application fee securely
                      </Button>
                    )}
                  </>
                )}
              </div>

              <div className="applicant-payment-history">
                <div className="applicant-payment-history-heading">
                  <h3>Payment history</h3>
                  <span>
                    {paymentHistory.length}{" "}
                    {paymentHistory.length === 1 ? "order" : "orders"}
                  </span>
                </div>
                {paymentHistory.length === 0 ? (
                  <p className="applicant-payment-empty">
                    No payment transactions have been initiated for this
                    application.
                  </p>
                ) : (
                  <div className="applicant-payment-table-wrap">
                    <table className="applicant-payment-table">
                      <thead>
                        <tr>
                          <th>Payment reference</th>
                          <th>Type</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Payment method</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentHistory.map((order) => {
                          const latest = order.transactions?.[0];
                          const status = order.status.replaceAll("_", " ");
                          return (
                            <tr key={order.id}>
                              <td>
                                <strong>{order.order_number}</strong>
                                {latest?.payment_id && (
                                  <small>{latest.payment_id}</small>
                                )}
                              </td>
                              <td>{order.purpose.replaceAll("_", " ")}</td>
                              <td>
                                ₹
                                {Number(order.amount).toLocaleString("en-IN", {
                                  minimumFractionDigits: 2,
                                })}
                              </td>
                              <td>
                                <span
                                  className={`applicant-payment-status ${order.status === "paid" ? "is-paid" : order.status === "failed" ? "is-failed" : "is-pending"}`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td>
                                {latest?.payment_method
                                  ? latest.payment_method.toUpperCase()
                                  : order.provider
                                    ? order.provider.toUpperCase()
                                    : "—"}
                              </td>
                              <td>
                                {order.paid_at
                                  ? new Date(order.paid_at).toLocaleString(
                                      "en-IN",
                                    )
                                  : order.created_at
                                    ? new Date(order.created_at).toLocaleString(
                                        "en-IN",
                                      )
                                    : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="applicant-payment-note">
                <strong>Other admission payments</strong>
                <p>
                  Additional admission or programme charges will appear here
                  when they are formally raised by the institution. They are not
                  currently included in this application's payable amount.
                </p>
              </div>
            </section>
          )}
          {step === "review" && (
            <>
              <div className="applicant-step-heading">
                <div>
                  <h2>Review and submit your application</h2>
                  <p>
                    Check the information below. Use Edit to return to a section
                    and make corrections before submission.
                  </p>
                </div>
              </div>
              <section className="applicant-review-section">
                <div className="applicant-review-section-heading">
                  <h3>Programme and admission</h3>
                  {editable && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setStep("programme")}
                    >
                      Edit
                    </Button>
                  )}
                </div>
                <dl className="applicant-review-grid">
                  <div>
                    <dt>Institution</dt>
                    <dd>{applicant?.institution?.name || "Not available"}</dd>
                  </div>
                  <div>
                    <dt>Programme</dt>
                    <dd>{application.programme || "Not available"}</dd>
                  </div>
                  <div>
                    <dt>Programme code</dt>
                    <dd>{application.programme_code || "—"}</dd>
                  </div>
                  <div>
                    <dt>Admission intake</dt>
                    <dd>{application.intake || "—"}</dd>
                  </div>
                  <div>
                    <dt>Academic session</dt>
                    <dd>{application.academic_session || "—"}</dd>
                  </div>
                </dl>
              </section>
              <section className="applicant-review-section">
                <div className="applicant-review-section-heading">
                  <h3>Personal information</h3>
                  {editable && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setStep("personal")}
                    >
                      Edit
                    </Button>
                  )}
                </div>
                <dl className="applicant-review-grid">
                  {[
                    [
                      "Applicant name",
                      [
                        personal.first_name,
                        personal.middle_name,
                        personal.last_name,
                      ]
                        .filter(Boolean)
                        .join(" "),
                    ],
                    ["Date of birth", personal.dob],
                    ["Gender", personal.gender],
                    ["Category", personal.category],
                    ["Nationality", personal.nationality],
                    ["Father / guardian", personal.father_name],
                    ["Mother", personal.mother_name],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || "Not provided"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="applicant-review-section">
                <div className="applicant-review-section-heading">
                  <h3>Contact and address</h3>
                  {editable && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setStep("contact")}
                    >
                      Edit
                    </Button>
                  )}
                </div>
                <dl className="applicant-review-grid">
                  {[
                    ["Email address", applicant?.email],
                    ["Mobile number", personal.phone],
                    [
                      "Address",
                      [
                        personal.address_line,
                        personal.city,
                        personal.state,
                        personal.pin_code,
                      ]
                        .filter(Boolean)
                        .join(", "),
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || "Not provided"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="applicant-review-section">
                <div className="applicant-review-section-heading">
                  <h3>Academic qualifications</h3>
                  {editable && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setStep("academic")}
                    >
                      Edit
                    </Button>
                  )}
                </div>
                {qualifications.length ? (
                  <div className="applicant-review-qualifications">
                    {qualifications.map((item, index) => (
                      <div key={item.id ?? index}>
                        <strong>
                          {qualificationLevelLabel(item.qualification_level)}
                          {item.qualification_name
                            ? ` · ${item.qualification_name}`
                            : ""}
                        </strong>
                        <span>
                          {[
                            item.board_or_university,
                            item.institution_name,
                            item.passing_year ? String(item.passing_year) : "",
                            item.result_status?.replaceAll("_", " "),
                            item.percentage ? `${item.percentage}%` : "",
                            item.cgpa ? `CGPA ${item.cgpa}` : "",
                            item.stream_or_subjects,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "No further details"}
                        </span>
                        {(item.subjects ?? []).length > 0 && (
                          <ul className="applicant-review-subjects">
                            {(item.subjects ?? []).map(
                              (subject, subjectIndex) => (
                                <li
                                  key={
                                    subject.id ??
                                    `${subject.subject_name}-${subjectIndex}`
                                  }
                                >
                                  {subject.subject_name}:{" "}
                                  {subject.marks_obtained}/
                                  {subject.maximum_marks}
                                  {subject.percentage !== null &&
                                  subject.percentage !== undefined
                                    ? ` (${subject.percentage}%)`
                                    : ""}
                                </li>
                              ),
                            )}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="applicant-review-empty">
                    No academic qualifications provided.
                  </p>
                )}
              </section>
              {[
                ...personalExtraFields,
                ...contactExtraFields,
                ...academicExtraFields,
              ].some(
                (item) =>
                  answers[item.field_key] !== undefined &&
                  answers[item.field_key] !== "",
              ) && (
                <section className="applicant-review-section">
                  <div className="applicant-review-section-heading">
                    <h3>Other details</h3>
                  </div>
                  <dl className="applicant-review-grid">
                    {[
                      ...personalExtraFields,
                      ...contactExtraFields,
                      ...academicExtraFields,
                    ]
                      .filter(
                        (item) =>
                          answers[item.field_key] !== undefined &&
                          answers[item.field_key] !== "",
                      )
                      .map((item) => {
                        const value = answers[item.field_key];
                        const display =
                          typeof value === "boolean"
                            ? value
                              ? "Yes"
                              : "No"
                            : (item.options.find(
                                (option) => option.value === String(value),
                              )?.label ?? String(value));
                        return (
                          <div key={item.id}>
                            <dt>
                              {item.label.replace(/\s*\d+\s*$/, "").trim()}
                            </dt>
                            <dd>{display}</dd>
                          </div>
                        );
                      })}
                  </dl>
                </section>
              )}
              <section className="applicant-review-section">
                <div className="applicant-review-section-heading">
                  <h3>Uploaded documents</h3>
                  {editable && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setStep("documents")}
                    >
                      View uploads
                    </Button>
                  )}
                </div>
                {documentFields.length ? (
                  <div className="applicant-review-documents">
                    {documentFields.map((item) => {
                      const uploaded = documents.find(
                        (document) => document.document_type === item.field_key,
                      );
                      return (
                        <div key={item.id}>
                          <span>
                            {item.label.replace(/\s*\d+\s*$/, "").trim()}
                          </span>
                          <small>
                            {uploaded
                              ? `${uploaded.original_filename} · ${uploaded.verification_status.replaceAll("_", " ")}`
                              : item.is_required
                                ? "Required · Not uploaded"
                                : "Optional · Not uploaded"}
                          </small>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="applicant-review-empty">
                    No documents are configured for this intake.
                  </p>
                )}
              </section>
              {editable && (
                <div className="applicant-final-declaration">
                  <label>
                    <input
                      type="checkbox"
                      checked={declarationAccepted}
                      onChange={(event) =>
                        setDeclarationAccepted(event.target.checked)
                      }
                      disabled={busy}
                    />
                    <span>
                      I declare that the information provided in this
                      application is true and complete to the best of my
                      knowledge, and I agree to the institution’s applicable
                      admission rules and privacy notice.
                    </span>
                  </label>
                  <p>
                    After submission, your application will move to{" "}
                    <strong>Under Review</strong> and you will no longer be able
                    to edit it.
                  </p>
                </div>
              )}
              {!editable && (
                <OolaAlert role="alert" variant="success">
                  Your application has been submitted and is now under review.
                </OolaAlert>
              )}
            </>
          )}
          <div className="applicant-editor-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/applicant/applications")}
            >
              Back to applications
            </Button>
            <span className="applicant-form-nav-actions">
              {stepIndex > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void move(steps[stepIndex - 1].key)}
                >
                  Previous
                </Button>
              )}
              {step !== "review" ? (
                <Button
                  type="button"
                  disabled={!editable || busy}
                  loading={busy}
                  onClick={() => void move(steps[stepIndex + 1].key)}
                >
                  {step === "documents" ? "Continue" : "Save and continue"}
                </Button>
              ) : editable ? (
                <Button
                  type="button"
                  disabled={busy || !declarationAccepted}
                  loading={busy}
                  onClick={() => void submitApplication()}
                >
                  Submit application
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate("/applicant/applications")}
                >
                  Done
                </Button>
              )}
            </span>
          </div>
        </form>
      </Card>
      {!editable && (
        <Card className="applicant-clarifications-panel">
          <h2>Institution clarification requests</h2>
          <p>
            Respond to requests from the admissions team here. Your submitted
            application remains locked; this response does not edit your
            original answers.
          </p>
          {clarifications.length === 0 ? (
            <p>No clarification requests are currently pending.</p>
          ) : (
            clarifications.map((item) => (
              <section className="applicant-clarification-item" key={item.id}>
                <div>
                  <strong>{item.request_text}</strong>
                  <span className={`applicant-status ${item.status}`}>
                    {item.status.replaceAll("_", " ")}
                  </span>
                </div>
                {item.requested_fields.length > 0 && (
                  <small>
                    Requested information: {item.requested_fields.join(", ")}
                  </small>
                )}
                {item.due_at && (
                  <small>
                    Response due:{" "}
                    {new Date(item.due_at).toLocaleString("en-IN")}
                  </small>
                )}
                {item.applicant_response && (
                  <p>
                    <strong>Your response:</strong> {item.applicant_response}
                  </p>
                )}
                {item.status === "open" && (
                  <>
                    <label htmlFor={`clarification-response-${item.id}`}>
                      Your response
                    </label>
                    <textarea
                      id={`clarification-response-${item.id}`}
                      rows={4}
                      maxLength={5000}
                      value={clarificationResponses[item.id] ?? ""}
                      onChange={(event) =>
                        setClarificationResponses((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                    />
                    <Button
                      type="button"
                      disabled={
                        busy ||
                        (clarificationResponses[item.id] ?? "").trim().length <
                          2
                      }
                      loading={busy}
                      onClick={() => void submitClarificationResponse(item.id)}
                    >
                      Submit response
                    </Button>
                  </>
                )}
              </section>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
