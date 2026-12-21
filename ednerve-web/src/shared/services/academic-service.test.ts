import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));

import apiClient from "@/shared/lib/api-client";
import { academicService, academicStructureService } from "./academic-service";
import { makeAcademicSession, makeProgramme, makeSubject } from "@/test/factories";

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);
const put = vi.mocked(apiClient.put);
const patch = vi.mocked(apiClient.patch);
const del = vi.mocked(apiClient.delete);

describe("academicService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads academic units and sessions", async () => {
    const units = {
      academic_units: [{ id: 1, code: "CSE", name: "Computer Science", status: "active" }],
    };
    const sessions = { sessions: [makeAcademicSession()] };

    get.mockResolvedValueOnce({ data: units });
    await expect(academicService.getAcademicUnits()).resolves.toEqual(units);
    expect(get).toHaveBeenCalledWith("/academic-units");

    get.mockResolvedValueOnce({ data: sessions });
    await expect(academicService.getSessions()).resolves.toEqual(sessions);
    expect(get).toHaveBeenLastCalledWith("/academic-sessions");
  });

  it("creates, updates, activates and deactivates academic sessions", async () => {
    const session = makeAcademicSession();
    const createPayload = {
      code: "2027-28",
      name: "Academic Session 2027-28",
      start_date: "2027-07-01",
      end_date: "2028-06-30",
      is_active: true,
      status: "active" as const,
    };

    post.mockResolvedValueOnce({ data: { message: "Created.", session } });
    await expect(academicService.createSession(createPayload)).resolves.toEqual({
      message: "Created.",
      session,
    });
    expect(post).toHaveBeenCalledWith("/academic-sessions", createPayload);

    put.mockResolvedValueOnce({ data: { message: "Updated.", session } });
    await expect(
      academicService.updateSession(5, { name: "Renamed" }),
    ).resolves.toEqual({ message: "Updated.", session });
    expect(put).toHaveBeenCalledWith("/academic-sessions/5", { name: "Renamed" });

    del.mockResolvedValueOnce({ data: { message: "Deactivated." } });
    await expect(academicService.deactivateSession(5)).resolves.toEqual({
      message: "Deactivated.",
    });
    expect(del).toHaveBeenCalledWith("/academic-sessions/5");

    patch.mockResolvedValueOnce({ data: { message: "Activated.", session } });
    await expect(academicService.activateSession(5)).resolves.toEqual({
      message: "Activated.",
      session,
    });
    expect(patch).toHaveBeenCalledWith("/academic-sessions/5/activate");
  });

  it("loads and mutates subjects and subject categories", async () => {
    const subject = makeSubject();
    const categories = {
      categories: [
        { id: 3, institution_id: 10, code: "PCC", name: "Programme Core", description: null, status: "active" },
      ],
    };

    get.mockResolvedValueOnce({ data: { subjects: [subject] } });
    await expect(academicService.getSubjects()).resolves.toEqual({ subjects: [subject] });
    expect(get).toHaveBeenCalledWith("/subjects");

    get.mockResolvedValueOnce({ data: categories });
    await expect(academicService.getSubjectCategories()).resolves.toEqual(categories);
    expect(get).toHaveBeenLastCalledWith("/subject-categories");

    const categoryPayload = { code: "PCC", name: "Programme Core", description: null };
    post.mockResolvedValueOnce({ data: { message: "Created.", category: categories.categories[0] } });
    await expect(academicService.createSubjectCategory(categoryPayload)).resolves.toEqual({
      message: "Created.",
      category: categories.categories[0],
    });
    expect(post).toHaveBeenCalledWith("/subject-categories", categoryPayload);

    const createPayload = { code: "CS101", name: "Intro", credits: 4 };
    post.mockResolvedValueOnce({ data: { message: "Created.", subject } });
    await expect(academicService.createSubject(createPayload)).resolves.toEqual({
      message: "Created.",
      subject,
    });
    expect(post).toHaveBeenLastCalledWith("/subjects", createPayload);

    put.mockResolvedValueOnce({ data: { message: "Updated.", subject } });
    await expect(academicService.updateSubject(11, { credits: 5 })).resolves.toEqual({
      message: "Updated.",
      subject,
    });
    expect(put).toHaveBeenCalledWith("/subjects/11", { credits: 5 });

    del.mockResolvedValueOnce({ data: { message: "Deactivated." } });
    await expect(academicService.deactivateSubject(11)).resolves.toEqual({
      message: "Deactivated.",
    });
    expect(del).toHaveBeenCalledWith("/subjects/11");
  });

  it("loads and mutates programmes", async () => {
    const programme = makeProgramme();

    get.mockResolvedValueOnce({ data: { programmes: [programme] } });
    await expect(academicService.getProgrammes()).resolves.toEqual({ programmes: [programme] });
    expect(get).toHaveBeenCalledWith("/programmes");

    const createPayload = {
      code: "MSCDS",
      name: "M.Sc. Data Science",
      level: "PG" as const,
      duration_semesters: 4,
    };
    post.mockResolvedValueOnce({ data: { message: "Created.", programme } });
    await expect(academicService.createProgramme(createPayload)).resolves.toEqual({
      message: "Created.",
      programme,
    });
    expect(post).toHaveBeenCalledWith("/programmes", createPayload);

    put.mockResolvedValueOnce({ data: { message: "Updated.", programme } });
    await expect(academicService.updateProgramme(1, { name: "Renamed" })).resolves.toEqual({
      message: "Updated.",
      programme,
    });
    expect(put).toHaveBeenCalledWith("/programmes/1", { name: "Renamed" });

    del.mockResolvedValueOnce({ data: { message: "Deactivated." } });
    await expect(academicService.deactivateProgramme(1)).resolves.toEqual({
      message: "Deactivated.",
    });
    expect(del).toHaveBeenCalledWith("/programmes/1");
  });

  it("builds the programme subjects query string and mutates mappings", async () => {
    const response = { programme: makeProgramme(), subjects: [] };

    get.mockResolvedValueOnce({ data: response });
    await expect(
      academicService.getProgrammeSubjects(1, {
        entry_type: "lateral_entry",
        curriculum_code: "GROUP_A",
        semester: 3,
      }),
    ).resolves.toEqual(response);
    expect(get).toHaveBeenCalledWith(
      "/programmes/1/subjects?entry_type=lateral_entry&curriculum_code=GROUP_A&semester=3",
    );

    get.mockResolvedValueOnce({ data: response });
    await academicService.getProgrammeSubjects(1);
    expect(get).toHaveBeenLastCalledWith("/programmes/1/subjects");

    const assignment = { id: 9, semester: 1 };
    const mapPayload = { programme_id: 1, subject_id: 11, semester: 1 };
    post.mockResolvedValueOnce({ data: { message: "Mapped.", assignment } });
    await expect(academicService.mapProgrammeSubject(mapPayload)).resolves.toEqual({
      message: "Mapped.",
      assignment,
    });
    expect(post).toHaveBeenCalledWith("/programme-subjects", mapPayload);

    put.mockResolvedValueOnce({ data: { message: "Updated.", assignment } });
    await expect(
      academicService.updateProgrammeSubject(9, { lecture_hours: 4 }),
    ).resolves.toEqual({ message: "Updated.", assignment });
    expect(put).toHaveBeenCalledWith("/programme-subjects/9", { lecture_hours: 4 });

    del.mockResolvedValueOnce({ data: { message: "Removed." } });
    await expect(academicService.removeProgrammeSubject(9)).resolves.toEqual({
      message: "Removed.",
    });
    expect(del).toHaveBeenCalledWith("/programme-subjects/9");
  });

  it("builds calendar event filters and mutates events", async () => {
    const event = {
      id: 2,
      institution_id: 10,
      academic_session_id: 5,
      title: "Mid-semester exams",
      event_type: "exam",
      starts_on: "2026-10-01",
      ends_on: "2026-10-10",
      is_all_day: true,
      description: null,
      status: "active",
    };
    const eventsResponse = { events: [event] };

    get.mockResolvedValueOnce({ data: eventsResponse });
    await expect(
      academicService.getCalendarEvents({
        academic_session_id: 5,
        event_type: "exam",
        status: "active",
        from: "2026-10-01",
        to: "2026-10-31",
      }),
    ).resolves.toEqual(eventsResponse);
    expect(get).toHaveBeenCalledWith(
      "/academic-calendar?academic_session_id=5&event_type=exam&status=active&from=2026-10-01&to=2026-10-31",
    );

    get.mockResolvedValueOnce({ data: { events: [] } });
    await academicService.getCalendarEvents();
    expect(get).toHaveBeenLastCalledWith("/academic-calendar");

    const createPayload = {
      title: "Holiday",
      event_type: "holiday" as const,
      starts_on: "2026-10-02",
    };
    post.mockResolvedValueOnce({ data: { event, message: "Created." } });
    await expect(academicService.createCalendarEvent(createPayload)).resolves.toEqual({
      event,
      message: "Created.",
    });
    expect(post).toHaveBeenCalledWith("/academic-calendar", createPayload);

    patch.mockResolvedValueOnce({ data: { event } });
    await expect(
      academicService.updateCalendarEvent(2, { title: "Renamed" }),
    ).resolves.toEqual({ event });
    expect(patch).toHaveBeenCalledWith("/academic-calendar/2", { title: "Renamed" });

    del.mockResolvedValueOnce({ data: { message: "Deleted." } });
    await expect(academicService.deleteCalendarEvent(2)).resolves.toEqual({
      message: "Deleted.",
    });
    expect(del).toHaveBeenCalledWith("/academic-calendar/2");
  });

  it("builds faculty workload filters and mutates workload entries", async () => {
    const entry = {
      id: 4,
      institution_id: 10,
      user_id: 7,
      academic_session_id: 5,
      subject_id: 11,
      programme_id: 1,
      semester: 1,
      section: "A",
      periods_per_week: 3,
      teaching_hours_per_week: 3,
      role: "faculty",
      notes: null,
      status: "active",
    };
    const workloadResponse = { entries: [entry] };

    get.mockResolvedValueOnce({ data: workloadResponse });
    await expect(
      academicService.getFacultyWorkload({
        user_id: 7,
        academic_session_id: 5,
        subject_id: 11,
        status: "active",
      }),
    ).resolves.toEqual(workloadResponse);
    expect(get).toHaveBeenCalledWith(
      "/faculty-workload?user_id=7&academic_session_id=5&subject_id=11&status=active",
    );

    get.mockResolvedValueOnce({ data: { entries: [] } });
    await academicService.getFacultyWorkload();
    expect(get).toHaveBeenLastCalledWith("/faculty-workload");

    const createPayload = { user_id: 7, periods_per_week: 3 };
    post.mockResolvedValueOnce({ data: { entries: [], entry } });
    await expect(academicService.createFacultyWorkload(createPayload)).resolves.toEqual({
      entries: [],
      entry,
    });
    expect(post).toHaveBeenCalledWith("/faculty-workload", createPayload);

    patch.mockResolvedValueOnce({ data: { entries: [], entry } });
    await expect(
      academicService.updateFacultyWorkload(4, { periods_per_week: 4 }),
    ).resolves.toEqual({ entries: [], entry });
    expect(patch).toHaveBeenCalledWith("/faculty-workload/4", { periods_per_week: 4 });

    del.mockResolvedValueOnce({ data: { message: "Deleted." } });
    await expect(academicService.deleteFacultyWorkload(4)).resolves.toEqual({
      message: "Deleted.",
    });
    expect(del).toHaveBeenCalledWith("/faculty-workload/4");
  });

  it("builds lesson plan filters and mutates lesson plans", async () => {
    const entry = {
      id: 6,
      institution_id: 10,
      subject_id: 11,
      academic_session_id: 5,
      syllabus_id: null,
      faculty_user_id: 7,
      programme_id: 1,
      semester: 1,
      section: "A",
      unit_number: "1",
      topic: "Arrays",
      planned_hours: 2,
      taught_hours: 2,
      planned_date: null,
      taught_date: null,
      status: "completed",
      remarks: null,
    };
    const planResponse = { entries: [entry] };

    get.mockResolvedValueOnce({ data: planResponse });
    await expect(
      academicService.getLessonPlans({
        subject_id: 11,
        academic_session_id: 5,
        faculty_user_id: 7,
        status: "completed",
      }),
    ).resolves.toEqual(planResponse);
    expect(get).toHaveBeenCalledWith(
      "/lesson-plans?subject_id=11&academic_session_id=5&faculty_user_id=7&status=completed",
    );

    get.mockResolvedValueOnce({ data: { entries: [] } });
    await academicService.getLessonPlans();
    expect(get).toHaveBeenLastCalledWith("/lesson-plans");

    const createPayload = { subject_id: 11, topic: "Arrays" };
    post.mockResolvedValueOnce({ data: { entries: [], entry } });
    await expect(academicService.createLessonPlan(createPayload)).resolves.toEqual({
      entries: [],
      entry,
    });
    expect(post).toHaveBeenCalledWith("/lesson-plans", createPayload);

    patch.mockResolvedValueOnce({ data: { entries: [], entry } });
    await expect(
      academicService.updateLessonPlan(6, { taught_hours: 3 }),
    ).resolves.toEqual({ entries: [], entry });
    expect(patch).toHaveBeenCalledWith("/lesson-plans/6", { taught_hours: 3 });

    del.mockResolvedValueOnce({ data: { message: "Deleted." } });
    await expect(academicService.deleteLessonPlan(6)).resolves.toEqual({
      message: "Deleted.",
    });
    expect(del).toHaveBeenCalledWith("/lesson-plans/6");
  });

  it("builds academic section filters and mutates sections", async () => {
    const section = {
      id: 8,
      institution_id: 10,
      academic_session_id: 5,
      programme_id: 1,
      semester: 1,
      code: "A",
      name: "Section A",
      capacity: 60,
      status: "active",
    };
    const sectionsResponse = { sections: [section] };

    get.mockResolvedValueOnce({ data: sectionsResponse });
    await expect(
      academicService.getAcademicSections({
        academic_session_id: 5,
        programme_id: 1,
        semester: 1,
        status: "active",
      }),
    ).resolves.toEqual(sectionsResponse);
    expect(get).toHaveBeenCalledWith(
      "/academic-sections?academic_session_id=5&programme_id=1&semester=1&status=active",
    );

    get.mockResolvedValueOnce({ data: { sections: [] } });
    await academicService.getAcademicSections();
    expect(get).toHaveBeenLastCalledWith("/academic-sections");

    const generatePayload = {
      academic_session_id: 5,
      programme_id: 1,
      total_capacity: 120,
      section_strength: 60,
      semester: null,
      kind: "section" as const,
      naming_convention: "alphabetical" as const,
    };
    post.mockResolvedValueOnce({
      data: { message: "Generated.", sections: [section], generated_count: 2 },
    });
    await expect(academicService.generateAcademicSections(generatePayload)).resolves.toEqual({
      message: "Generated.",
      sections: [section],
      generated_count: 2,
    });
    expect(post).toHaveBeenCalledWith("/academic-sections/generate", generatePayload);

    post.mockResolvedValueOnce({
      data: { message: "Allocated.", allocated: 100, unallocated: 20 },
    });
    await expect(
      academicService.allocateSectionStudents({ academic_session_id: 5, programme_id: 1 }),
    ).resolves.toEqual({ message: "Allocated.", allocated: 100, unallocated: 20 });
    expect(post).toHaveBeenLastCalledWith("/academic-sections/allocate-students", {
      academic_session_id: 5,
      programme_id: 1,
    });

    post.mockResolvedValueOnce({ data: { message: "Assigned." } });
    await expect(
      academicService.assignStudentToSection({ student_profile_id: 21, academic_section_id: 8 }),
    ).resolves.toEqual({ message: "Assigned." });
    expect(post).toHaveBeenLastCalledWith("/academic-sections/assign-student", {
      student_profile_id: 21,
      academic_section_id: 8,
    });

    const createPayload = { code: "B", name: "Section B", capacity: 60 };
    post.mockResolvedValueOnce({ data: { sections: [section], section } });
    await expect(academicService.createAcademicSection(createPayload)).resolves.toEqual({
      sections: [section],
      section,
    });
    expect(post).toHaveBeenLastCalledWith("/academic-sections", createPayload);

    patch.mockResolvedValueOnce({ data: { sections: [section], section } });
    await expect(
      academicService.updateAcademicSection(8, { capacity: 70 }),
    ).resolves.toEqual({ sections: [section], section });
    expect(patch).toHaveBeenCalledWith("/academic-sections/8", { capacity: 70 });

    del.mockResolvedValueOnce({ data: { message: "Deleted." } });
    await expect(academicService.deleteAcademicSection(8)).resolves.toEqual({
      message: "Deleted.",
    });
    expect(del).toHaveBeenCalledWith("/academic-sections/8");
  });

  it("builds subject registration filters and mutates registrations", async () => {
    const registration = {
      id: 12,
      institution_id: 10,
      student_profile_id: 21,
      academic_session_id: 5,
      programme_subject_id: 9,
      elective_group_id: null,
      semester: 1,
      status: "registered",
      registered_at: null,
    };
    const registrationsResponse = { registrations: [registration] };

    get.mockResolvedValueOnce({ data: registrationsResponse });
    await expect(
      academicService.getSubjectRegistrations({
        student_profile_id: 21,
        academic_session_id: 5,
        semester: 1,
        status: "registered",
      }),
    ).resolves.toEqual(registrationsResponse);
    expect(get).toHaveBeenCalledWith(
      "/subject-registrations?student_profile_id=21&academic_session_id=5&semester=1&status=registered",
    );

    get.mockResolvedValueOnce({ data: { registrations: [] } });
    await academicService.getSubjectRegistrations();
    expect(get).toHaveBeenLastCalledWith("/subject-registrations");

    post.mockResolvedValueOnce({
      data: { message: "Populated.", created: 3, restored: 1, skipped: 2 },
    });
    await expect(
      academicService.autoPopulateSubjectRegistrations({
        student_profile_id: 21,
        academic_session_id: 5,
        semester: 1,
      }),
    ).resolves.toEqual({ message: "Populated.", created: 3, restored: 1, skipped: 2 });
    expect(post).toHaveBeenCalledWith("/subject-registrations/auto-populate", {
      student_profile_id: 21,
      academic_session_id: 5,
      semester: 1,
    });

    const registerPayload = {
      student_profile_id: 21,
      academic_session_id: 5,
      items: [{ programme_subject_id: 9 }],
    };
    post.mockResolvedValueOnce({ data: registrationsResponse });
    await expect(academicService.registerSubjects(registerPayload)).resolves.toEqual(
      registrationsResponse,
    );
    expect(post).toHaveBeenLastCalledWith("/subject-registrations", registerPayload);

    patch.mockResolvedValueOnce({ data: registrationsResponse });
    await expect(academicService.updateSubjectRegistration(12, "dropped")).resolves.toEqual(
      registrationsResponse,
    );
    expect(patch).toHaveBeenCalledWith("/subject-registrations/12", { status: "dropped" });

    patch.mockResolvedValueOnce({ data: registrationsResponse });
    await academicService.updateSubjectRegistration(12, {
      programme_subject_id: 10,
      elective_group_id: null,
    });
    expect(patch).toHaveBeenLastCalledWith("/subject-registrations/12", {
      programme_subject_id: 10,
      elective_group_id: null,
    });

    del.mockResolvedValueOnce({ data: { message: "Removed." } });
    await expect(academicService.deleteSubjectRegistration(12)).resolves.toEqual({
      message: "Removed.",
    });
    expect(del).toHaveBeenCalledWith("/subject-registrations/12");
  });

  it("propagates request failures", async () => {
    const failure = new Error("network down");
    get.mockRejectedValueOnce(failure);
    await expect(academicService.getProgrammes()).rejects.toBe(failure);

    post.mockRejectedValueOnce(failure);
    await expect(
      academicService.createProgramme({
        code: "X",
        name: "X",
        level: "UG",
        duration_semesters: 4,
      }),
    ).rejects.toBe(failure);
  });
});

describe("academicStructureService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and mutates subject components", async () => {
    const component = {
      id: 1,
      institution_id: 10,
      subject_id: 11,
      kind: "theory",
      credits: 3,
      hours_per_week: 3,
      max_marks: 100,
      position: 1,
      status: "active",
    };

    get.mockResolvedValueOnce({ data: { components: [component] } });
    await expect(academicStructureService.getSubjectComponents(11)).resolves.toEqual({
      components: [component],
    });
    expect(get).toHaveBeenCalledWith("/subjects/11/components");

    const upsertPayload = {
      kind: "theory" as const,
      credits: 3,
      hours_per_week: 3,
      max_marks: 100,
      position: 1,
    };
    post.mockResolvedValueOnce({ data: { component } });
    await expect(
      academicStructureService.upsertSubjectComponent(11, upsertPayload),
    ).resolves.toEqual({ component });
    expect(post).toHaveBeenCalledWith("/subjects/11/components", upsertPayload);

    del.mockResolvedValueOnce({ data: { message: "Removed." } });
    await expect(
      academicStructureService.removeSubjectComponent(11, "theory"),
    ).resolves.toEqual({ message: "Removed." });
    expect(del).toHaveBeenCalledWith("/subjects/11/components/theory");
  });

  it("loads and mutates subject prerequisites", async () => {
    const prerequisite = {
      id: 3,
      prerequisite: { id: 12, code: "MATH101", name: "Mathematics I", credits: 4 },
    };

    get.mockResolvedValueOnce({ data: { prerequisites: [prerequisite] } });
    await expect(academicStructureService.getSubjectPrerequisites(11)).resolves.toEqual({
      prerequisites: [prerequisite],
    });
    expect(get).toHaveBeenCalledWith("/subjects/11/prerequisites");

    post.mockResolvedValueOnce({ data: { prerequisite } });
    await expect(
      academicStructureService.addPrerequisite(11, 12),
    ).resolves.toEqual({ prerequisite });
    expect(post).toHaveBeenCalledWith("/subjects/11/prerequisites", {
      prerequisite_subject_id: 12,
    });

    del.mockResolvedValueOnce({ data: { message: "Removed." } });
    await expect(
      academicStructureService.removePrerequisite(11, 3),
    ).resolves.toEqual({ message: "Removed." });
    expect(del).toHaveBeenCalledWith("/subjects/11/prerequisites/3");
  });

  it("builds elective group filters and mutates groups", async () => {
    const group = {
      id: 5,
      institution_id: 10,
      programme_id: 1,
      semester: 2,
      entry_type: "regular",
      curriculum_code: "DEFAULT",
      code: "OPEN-II",
      name: "Open Elective II",
      required_choices: 1,
      status: "active",
      programme: null,
      programme_subjects: [],
    };

    get.mockResolvedValueOnce({ data: { groups: [group] } });
    await expect(
      academicStructureService.getElectiveGroups({
        programme_id: 1,
        semester: 2,
        entry_type: "lateral_entry",
        curriculum_code: "GROUP_A",
      }),
    ).resolves.toEqual({ groups: [group] });
    expect(get).toHaveBeenCalledWith(
      "/elective-groups?programme_id=1&semester=2&entry_type=lateral_entry&curriculum_code=GROUP_A",
    );

    get.mockResolvedValueOnce({ data: { groups: [] } });
    await academicStructureService.getElectiveGroups();
    expect(get).toHaveBeenLastCalledWith("/elective-groups");

    const createPayload = {
      programme_id: 1,
      semester: 2,
      code: "OPEN-II",
      name: "Open Elective II",
    };
    post.mockResolvedValueOnce({ data: { group } });
    await expect(academicStructureService.createElectiveGroup(createPayload)).resolves.toEqual({
      group,
    });
    expect(post).toHaveBeenCalledWith("/elective-groups", createPayload);

    patch.mockResolvedValueOnce({ data: { group } });
    await expect(
      academicStructureService.updateElectiveGroup(5, { name: "Renamed" }),
    ).resolves.toEqual({ group });
    expect(patch).toHaveBeenCalledWith("/elective-groups/5", { name: "Renamed" });

    del.mockResolvedValueOnce({ data: { message: "Deactivated." } });
    await expect(academicStructureService.deactivateElectiveGroup(5)).resolves.toEqual({
      message: "Deactivated.",
    });
    expect(del).toHaveBeenCalledWith("/elective-groups/5");

    post.mockResolvedValueOnce({ data: { group } });
    await expect(
      academicStructureService.attachElectiveGroupSubject(5, 9),
    ).resolves.toEqual({ group });
    expect(post).toHaveBeenLastCalledWith("/elective-groups/5/subjects", {
      programme_subject_id: 9,
    });

    del.mockResolvedValueOnce({ data: { group } });
    await expect(
      academicStructureService.detachElectiveGroupSubject(5, 9),
    ).resolves.toEqual({ group });
    expect(del).toHaveBeenLastCalledWith("/elective-groups/5/subjects/9");
  });

  it("builds syllabi filters and mutates syllabus lifecycle", async () => {
    const syllabus = {
      id: 7,
      institution_id: 10,
      subject_id: 11,
      academic_session_id: 5,
      version: "2026.1",
      title: "Mathematics I",
      status: "draft",
      author_id: 3,
      approved_by: null,
      approved_at: null,
      published_by: null,
      published_at: null,
      superseded_by: null,
      subject: null,
      academic_session: null,
      author: null,
      approver: null,
      units: [],
    };

    get.mockResolvedValueOnce({ data: { syllabi: [syllabus] } });
    await expect(
      academicStructureService.getSyllabi({ subject_id: 11, status: "draft" }),
    ).resolves.toEqual({ syllabi: [syllabus] });
    expect(get).toHaveBeenCalledWith("/syllabi?subject_id=11&status=draft");

    get.mockResolvedValueOnce({ data: { syllabi: [] } });
    await academicStructureService.getSyllabi();
    expect(get).toHaveBeenLastCalledWith("/syllabi");

    get.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.getSyllabus(7)).resolves.toEqual({ syllabus });
    expect(get).toHaveBeenLastCalledWith("/syllabi/7");

    const createPayload = { subject_id: 11, version: "2026.1", title: "Mathematics I" };
    post.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.createSyllabus(createPayload)).resolves.toEqual({
      syllabus,
    });
    expect(post).toHaveBeenCalledWith("/syllabi", createPayload);

    put.mockResolvedValueOnce({ data: { syllabus } });
    await expect(
      academicStructureService.updateSyllabus(7, { title: "Renamed" }),
    ).resolves.toEqual({ syllabus });
    expect(put).toHaveBeenCalledWith("/syllabi/7", { title: "Renamed" });

    post.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.submitSyllabus(7)).resolves.toEqual({ syllabus });
    expect(post).toHaveBeenLastCalledWith("/syllabi/7/submit");

    post.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.approveSyllabus(7)).resolves.toEqual({ syllabus });
    expect(post).toHaveBeenLastCalledWith("/syllabi/7/approve");

    post.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.requestSyllabusChanges(7)).resolves.toEqual({
      syllabus,
    });
    expect(post).toHaveBeenLastCalledWith("/syllabi/7/request-changes");

    post.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.publishSyllabus(7)).resolves.toEqual({ syllabus });
    expect(post).toHaveBeenLastCalledWith("/syllabi/7/publish");

    post.mockResolvedValueOnce({ data: { syllabus } });
    await expect(academicStructureService.cloneSyllabus(7, "2027.1")).resolves.toEqual({
      syllabus,
    });
    expect(post).toHaveBeenLastCalledWith("/syllabi/7/clone", { version: "2027.1" });

    post.mockResolvedValueOnce({ data: { syllabus } });
    await academicStructureService.cloneSyllabus(7);
    expect(post).toHaveBeenLastCalledWith("/syllabi/7/clone", {});

    del.mockResolvedValueOnce({ data: { message: "Archived." } });
    await expect(academicStructureService.archiveSyllabus(7)).resolves.toEqual({
      message: "Archived.",
    });
    expect(del).toHaveBeenCalledWith("/syllabi/7");
  });

  it("propagates request failures", async () => {
    const failure = new Error("boom");
    get.mockRejectedValueOnce(failure);
    await expect(academicStructureService.getSyllabus(7)).rejects.toBe(failure);

    post.mockRejectedValueOnce(failure);
    await expect(academicStructureService.approveSyllabus(7)).rejects.toBe(failure);
  });
});
