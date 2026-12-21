
/* src/constants/CONSTANTS.ts */

/* ---------- Roles: match Laravel role.code ---------- */

export const ROLES = {
  SUPER_ADMIN: "superadmin",
  INSTITUTION_ADMIN: "institution_admin",
  DEPARTMENT_HEAD: "department_head",
  FACULTY: "faculty",
  STUDENT: "student",
  PARENT: "parent",
  ACCOUNTANT: "accountant",
} as const;

export type RoleType = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<RoleType, string> = {
  superadmin: "Super Administrator",
  institution_admin: "Institution Administrator",
  department_head: "Department Head",
  faculty: "Faculty",
  student: "Student",
  parent: "Parent",
  accountant: "Accountant",
};

/* ---------- Institution account type ---------- */

export const ACCOUNT_TYPES = {
  INSTITUTION: "institution",
  PLATFORM: "platform",
} as const;

export type AccountType = (typeof ACCOUNT_TYPES)[keyof typeof ACCOUNT_TYPES];

/* ---------- Gender ---------- */

export const GENDERS = {
  MALE: "Male",
  FEMALE: "Female",
  OTHER: "Other",
} as const;

export type GenderType = (typeof GENDERS)[keyof typeof GENDERS];

export const GENDER_OPTIONS: GenderType[] = [
  GENDERS.MALE,
  GENDERS.FEMALE,
  GENDERS.OTHER,
];
