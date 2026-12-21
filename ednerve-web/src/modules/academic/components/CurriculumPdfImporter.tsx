import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

(pdfjsLib as unknown as { GlobalWorkerOptions: { workerSrc: string } }).GlobalWorkerOptions.workerSrc = pdfWorker;

type Course = {
  course_code: string;
  course_name: string;
  course_type?: string;
  credits: number | null;
  semester: number;
  subject_id: number | null;
  create_subject: boolean;
  match_status: string;
  matched_subject: { id: number; code: string; name: string } | null;
  lecture_hours: number;
  tutorial_hours: number;
  practical_hours: number;
  experiential_hours: number;
  theory_marks: number | null;
  practical_marks: number | null;
  oral_marks: number | null;
  duration_weeks: number | null;
};

type Preview = {
  study_year: number | null;
  curriculum_code: string;
  entry_type: "regular" | "lateral_entry";
  courses: Course[];
  programme_name: string;
  programme_code: string;
};
type ApiError = { response?: { data?: { message?: string; errors?: Record<string, string[]> } }; message?: string };
type Progress = { text: string; progress: number };
type TesseractWorker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;
type ExtractedData = {
  study_year?: number | null;
  curriculum_code?: string;
  entry_type?: "regular" | "lateral_entry";
  programme_name?: string;
  programme_code?: string;
  semesters?: Array<{ semester: number; courses: Array<Record<string, unknown>> }>;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null) {
    const apiError = error as ApiError;
    const firstValidationError = Object.values(apiError.response?.data?.errors ?? {}).flat()[0];
    return firstValidationError || apiError.response?.data?.message || apiError.message || fallback;
  }
  return fallback;
}

async function readPdf(
  file: File,
  onProgress: (progress: Progress) => void,
  isCancelled: () => boolean,
  setWorker: (worker: TesseractWorker | null) => void,
): Promise<string[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  if (pdf.numPages > 150) throw new Error("This PDF has more than 150 pages. Please split it into smaller documents.");
  const pages: string[] = [];
  const pagesNeedingOcr: number[] = [];

  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    if (isCancelled()) throw new Error("PDF analysis cancelled.");
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const text = content.items.map((item) => "str" in item ? item.str : "").join(" ").trim();
    pages.push(text);
    if (text.length < 35) pagesNeedingOcr.push(pageNo);
  }

  if (!pagesNeedingOcr.length) return pages;

  onProgress({ text: `Preparing OCR for ${pagesNeedingOcr.length} scanned or image-based page(s)…`, progress: 0.02 });
  const { createWorker } = await import("tesseract.js");
  let activeOcrPage = pagesNeedingOcr[0];
  const worker = await createWorker("eng", 1, {
    logger: (message) => {
      if (message.status === "recognizing text") {
        onProgress({
          text: `OCR in progress: page ${activeOcrPage} of ${pdf.numPages}…`,
          progress: 0.05 + message.progress * 0.45,
        });
      }
    },
  });
  setWorker(worker);

  try {
    for (let index = 0; index < pagesNeedingOcr.length; index++) {
      if (isCancelled()) throw new Error("PDF analysis cancelled.");
      const pageNo = pagesNeedingOcr[index];
      activeOcrPage = pageNo;
      const page = await pdf.getPage(pageNo);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Unable to prepare a PDF page for OCR in this browser.");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      const result = await worker.recognize(canvas);
      pages[pageNo - 1] = result.data.text.trim();
      canvas.width = 0;
      canvas.height = 0;
      onProgress({
        text: `OCR completed for ${index + 1} of ${pagesNeedingOcr.length} scanned page(s)…`,
        progress: 0.05 + ((index + 1) / pagesNeedingOcr.length) * 0.45,
      });
    }
  } finally {
    setWorker(null);
    await worker.terminate();
  }

  return pages;
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Many university subject codes end with the semester suffix (e.g. _01, _2).
// Treat that suffix as the authoritative semester when it is present.
function semesterFromCourseCode(courseCode: string): number | null {
  // Course codes in the source curriculum use _01, _02, etc.
  const match = courseCode.trim().match(/_(\d{1,2})$/);
  if (!match) return null;
  const semester = Number(match[1]);
  return Number.isInteger(semester) && semester >= 1 && semester <= 20 ? semester : null;
}

function semesterFromPageText(pageText: string): number | null {
  // Read explicit semester labels from page/table headings (e.g. Semester I, SEMESTER-II, Semester 2).
  const text = pageText.slice(0, 2500);
  const roman: Record<string, number> = {
    I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8,
    IX: 9, X: 10, XI: 11, XII: 12,
  };
  const match = text.match(/\b(?:semester|sem\.?)\s*[-:–]?\s*(XII|XI|IX|VIII|VII|VI|V|IV|III|II|I|\d{1,2})\b/i);
  if (!match) return null;
  const token = match[1].toUpperCase();
  const semester = /^\d+$/.test(token) ? Number(token) : roman[token];
  return Number.isInteger(semester) && semester >= 1 && semester <= 20 ? semester : null;
}

export default function CurriculumPdfImporter({
  file,
  programmeIds,
  semesterLimit = 20,
  onImported,
  registerAnalyse,
}: {
  file: File | null;
  programmeIds: number[];
  semesterLimit?: number;
  onImported?: () => void;
  registerAnalyse: (handler: (() => void) | null) => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [year, setYear] = useState(1);
  const [group, setGroup] = useState("DEFAULT");
  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const cancelRequested = useRef(false);
  const ocrWorker = useRef<TesseractWorker | null>(null);


  const update = (index: number, patch: Partial<Course>) =>
    setCourses((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row));

  const analyse = useCallback(async () => {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      toast.error("PDF must be 30 MB or smaller.");
      return;
    }

    cancelRequested.current = false;
    setBusy(true);
    setPreview(null);
    setCourses([]);
    setProgress({ text: "Reading PDF pages…", progress: 0 });

    try {
      const pages = await readPdf(
        file,
        setProgress,
        () => cancelRequested.current,
        (worker) => { ocrWorker.current = worker; },
      );
      if (cancelRequested.current) throw new Error("PDF analysis cancelled.");

      const extractedText = pages
        .map((page, index) => `--- PAGE ${index + 1} ---\n${page.trim()}`)
        .filter((page) => page.split("\n").slice(1).join("\n").trim().length > 0)
        .join("\n\n");

      if (extractedText.replace(/--- PAGE \d+ ---/g, "").trim().length < 80) {
        throw new Error("Very little readable text was found, even after OCR. Try a clearer scan or a higher-quality PDF.");
      }

      setProgress({ text: "Sending extracted text securely to the OolaEdNerve API for NVIDIA AI analysis…", progress: 0.58 });
      const extractionResponse = await apiClient.post<{ data: ExtractedData }>(
        "/curriculum-pdf/preview",
        { extracted_text: extractedText },
        { timeout: 180000 },
      );
      const extracted = extractionResponse.data.data;
      const flattened: Course[] = [];
      const generatedCodeStamp = Date.now().toString(36).slice(-5).toUpperCase();
      const semesterBlocks = extracted.semesters ?? [];
      const pageSemesterCandidates = [...new Set(pages
        .map((page) => semesterFromPageText(page))
        .filter((semester): semester is number => semester !== null))];

      for (const [blockIndex, semesterBlock] of semesterBlocks.entries()) {
        const blockSemester = Number(semesterBlock.semester);
        const validBlockSemester = Number.isInteger(blockSemester) && blockSemester >= 1 && blockSemester <= 20
          ? blockSemester
          : null;
        // If the model omitted a block semester, use the semester heading detected on the PDF page(s).
        const pageSemester = pageSemesterCandidates.length === 1
          ? pageSemesterCandidates[0]
          : pageSemesterCandidates.length === semesterBlocks.length
            ? pageSemesterCandidates[blockIndex]
            : null;

        for (const raw of semesterBlock.courses ?? []) {
          const name = String(raw.course_name ?? raw.subject_name ?? raw.name ?? "").trim();
          if (!name) continue;
          const code = String(raw.course_code ?? raw.subject_code ?? raw.code ?? "").trim();
          const semester = semesterFromCourseCode(code) ?? validBlockSemester ?? pageSemester;
          if (semester === null) continue;
          flattened.push({
            course_code: code || `PDF-S${semester}-${generatedCodeStamp}-${flattened.length + 1}`,
            course_name: name,
            course_type: String(raw.course_type ?? "theory"),
            credits: toNumber(raw.credits),
            semester,
            subject_id: null,
            create_subject: true,
            match_status: "pending",
            matched_subject: null,
            lecture_hours: Number(raw.lecture_hours) || 0,
            tutorial_hours: Number(raw.tutorial_hours) || 0,
            practical_hours: Number(raw.practical_hours) || 0,
            experiential_hours: Number(raw.experiential_hours) || 0,
            theory_marks: toNumber(raw.theory_marks),
            practical_marks: toNumber(raw.practical_marks),
            oral_marks: toNumber(raw.oral_marks),
            duration_weeks: toNumber(raw.duration_weeks),
          });
        }
      }

      if (!flattened.length) {
        throw new Error("NVIDIA did not identify any course rows. Check the PDF text or try a clearer document.");
      }

      setProgress({ text: "Matching extracted courses against this institution’s Subject Master…", progress: 0.88 });
      const matchResponse = await apiClient.post<{ data: { courses: Course[] } }>(
        "/curriculum-pdf/match",
        { courses: flattened },
      );
      const matched = matchResponse.data.data.courses.map((course, index) => {
        const original = flattened[index];
        const courseCode = String(course.course_code ?? original?.course_code ?? "").trim();
        // The match endpoint is for Subject Master matching; retain the semester already
        // resolved from the source code, AI semester block, or PDF page heading.
        const semester = semesterFromCourseCode(courseCode)
          ?? toNumber(course.semester)
          ?? original?.semester
          ?? null;
        if (semester === null || !Number.isInteger(semester) || semester < 1 || semester > 20) {
          throw new Error(`Unable to determine semester for course ${courseCode || course.course_name}. Check the PDF semester heading or course code suffix before importing.`);
        }
        return { ...original, ...course, course_code: courseCode, semester };
      });

      const inferredYear = Number(extracted.study_year);
      const selectedYear = Number.isInteger(inferredYear) && inferredYear >= 1 && inferredYear <= 10 ? inferredYear : 1;
      const curriculumCode = String(extracted.curriculum_code || "DEFAULT").trim().toUpperCase();

      setCourses(matched);
      setYear(selectedYear);
      setGroup(curriculumCode);
      setPreview({
        study_year: extracted.study_year ?? null,
        curriculum_code: curriculumCode,
        entry_type: extracted.entry_type === "lateral_entry" ? "lateral_entry" : "regular",
        courses: matched,
        programme_name: extracted.programme_name ?? "",
        programme_code: extracted.programme_code ?? "",
      });
      setProgress(null);
      toast.success(`${matched.length} course rows extracted. Review all rows before importing.`);
    } catch (error: unknown) {
      setProgress(null);
      const message = getErrorMessage(error, "Unable to analyse this PDF.");
      if (message === "PDF analysis cancelled.") toast.info("PDF analysis cancelled.");
      else toast.error(message);
    } finally {
      ocrWorker.current = null;
      setBusy(false);
    }
  }, [file]);

  useEffect(() => {
    if (!file) {
      registerAnalyse(null);
      return;
    }

    registerAnalyse(() => {
      void analyse();
    });

    return () => registerAnalyse(null);
  }, [analyse, file, registerAnalyse]);

  const semesterCounts = courses.reduce<Record<number, number>>((counts, course) => {
    counts[course.semester] = (counts[course.semester] ?? 0) + 1;
    return counts;
  }, {});
  const validSemesterLimit = Number.isInteger(semesterLimit) && semesterLimit >= 1
    ? Math.min(semesterLimit, 20)
    : 20;
  const invalidSemesterRows = courses.filter((course) =>
    !Number.isInteger(course.semester) || course.semester < 1 || course.semester > validSemesterLimit
  ).length;

  const commit = async () => {
    if (!preview || !courses.length || invalidSemesterRows > 0) return;
    setBusy(true);
    try {
      const response = await apiClient.post("/curriculum-pdf/commit", {
        programme_ids: programmeIds,
        programme_code: preview.programme_code,
        study_year: year,
        curriculum_code: group.trim().toUpperCase() || "DEFAULT",
        entry_type: preview.entry_type,
        courses,
      });
      toast.success(response.data.message || "Curriculum imported successfully.");
      setPreview(null);
      setCourses([]);
      onImported?.();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Import failed. Review the subject matches and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bulk-data-pdf-card">
      <div className="bulk-data-pdf-heading">
        <div>
          <h3>AI-assisted Course Structure Import</h3>
          <p>
            Extract course details using PDF text extraction and OCR for scanned pages.
            NVIDIA AI analysis runs securely through the OolaEdNerve API. Review Subject
            Master matches and confirm before any records are created.
          </p>
        </div>
      </div>

      {progress && (
        <div className="bulk-data-note" aria-live="polite">
          <p>{progress.text}</p>
          <progress max={1} value={progress.progress} />
        </div>
      )}

      {preview && (
        <>
          <div className="bulk-data-pdf-settings">
            <label>
              Study year
              <input type="number" min={1} max={10} value={year} onChange={(event) => setYear(Number(event.target.value))} />
            </label>
            <label>
              Curriculum group / code
              <input value={group} onChange={(event) => setGroup(event.target.value)} placeholder="DEFAULT, GROUP_A, GROUP_B" />
            </label>
            <span>{programmeIds.length ? `${programmeIds.length} target programme(s)` : "Programme will be identified from the document, if available."}</span>
          </div>

          {(preview.programme_name || preview.programme_code) && (
            <p className="bulk-data-note">
              Document programme: {preview.programme_code ? `${preview.programme_code} — ` : ""}{preview.programme_name}
            </p>
          )}

          <div className="bulk-data-preview-table">
            <table>
              <thead>
                <tr>
                  <th>Semester</th>
                  <th>Course code</th>
                  <th>Course name</th>
                  <th>Credits</th>
                  <th>Subject Master match</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course, index) => (
                  <tr key={`${course.course_code}-${index}`}>
                    <td>
                      <select
                        aria-label={`Semester for ${course.course_code || course.course_name}`}
                        value={String(course.semester)}
                        onChange={(event) => update(index, { semester: Number(event.target.value) })}
                      >
                        {Array.from({ length: validSemesterLimit }, (_, semesterIndex) => semesterIndex + 1).map((semester) => (
                          <option key={semester} value={semester}>Semester {semester}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input value={course.course_code} onChange={(event) => update(index, { course_code: event.target.value, subject_id: null, matched_subject: null, match_status: "pending", create_subject: true })} />
                    </td>
                    <td>
                      <input value={course.course_name} onChange={(event) => update(index, { course_name: event.target.value, subject_id: null, matched_subject: null, match_status: "pending", create_subject: true })} />
                    </td>
                    <td>
                      <input type="number" min={0} max={99.9} step="0.1" value={course.credits ?? ""} onChange={(event) => update(index, { credits: toNumber(event.target.value) })} />
                    </td>
                    <td>
                      {course.matched_subject
                        ? `${course.matched_subject.code} — ${course.matched_subject.name}`
                        : "No match found"}
                    </td>
                    <td>
                      <label>
                        <input
                          type="checkbox"
                          checked={course.create_subject}
                          onChange={(event) => update(index, {
                            create_subject: event.target.checked,
                            subject_id: event.target.checked ? null : course.subject_id,
                          })}
                        />
                        Create Subject Master
                      </label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bulk-data-note" aria-live="polite">
            <strong>Semester distribution:</strong>{" "}
            {Array.from({ length: validSemesterLimit }, (_, index) => index + 1)
              .filter((semester) => semesterCounts[semester])
              .map((semester) => `Semester ${semester}: ${semesterCounts[semester]}`)
              .join(" · ") || "No courses assigned"}
            {invalidSemesterRows > 0 && (
              <span role="alert"> {invalidSemesterRows} course(s) have an invalid semester. Correct them before importing.</span>
            )}
          </div>
          <p className="bulk-data-note">
            {courses.length} course rows. A code beginning with PDF-S was generated because
            the source did not provide a course code; edit it if your institution has an
            established code. Existing Subject Master records can be reused across the
            selected programmes.
          </p>
          <button
            type="button"
            className="bulk-data-pdf-primary"
            disabled={busy || !courses.length || invalidSemesterRows > 0 || courses.some((course) => !course.course_code.trim() || !course.course_name.trim() || (!course.subject_id && !course.create_subject))}
            onClick={() => void commit()}
          >
            {busy ? "Importing…" : "Create missing subjects & map selected programmes"}
          </button>
        </>
      )}
    </section>
  );
}