# JSPM PRN and first-year fee workflow

## Workflow

1. Admission Officer configures the programme/session fee rows in Finance > Fee Structures. The first-year assessment snapshots active `annual` and `one_time` fee rows for the admitted applicant's programme and intake session.
2. In Admissions > Applications, open an admitted application and select **Prepare Student Fee Login**. The API provisions a student account/profile in `withheld` status, assigns the Student role, creates first-year dues and sends the standard time-limited activation email.
3. Student activates the ERP account, signs in, opens Student Portal > Fees and pays the outstanding first-year dues through the existing Razorpay student fee order/verification flow.
4. Admission Officer selects **Complete Enrolment**. The API requires an active student login and all first-year dues to be paid before enrolment. It then changes the profile to `current` and assigns the permanent registration number.
5. Academic services remain unavailable while the profile is `withheld`; the student profile and finance endpoints remain available for activation and payment.

## Fee assessment rules

- Fee structure rows are copied to `student_fee_dues` when the student fee login is prepared. Later changes to programme fee structures do not silently alter an existing assessment.
- Configure the programme/session fee structure before selecting **Prepare Student Fee Login**.
- The current fee-structure schema has no semester sequence field. This workflow therefore snapshots `annual` and `one_time` rows as the first-year assessment. Do not use unqualified `semester` rows for this first-year assessment until the fee structure schema records semester/year applicability.
- A revised assessment after preparation should be handled by an authorized fee-adjustment workflow; do not edit paid dues directly in SQL.

## JSPM 11-digit PRN

The PRN generator follows the JSPM University example format:

`L YY SS PP NNNN`

- `L`: one-digit programme-level code
- `YY`: last two digits of the admission academic-session start year
- `SS`: two-digit school code
- `PP`: two-digit programme code
- `NNNN`: sequential four-digit roll number for the same prefix

`student_profiles.registration_number` stores the permanent PRN. The PRN is generated once and reused for subsequent programme enrolments.

The official JSPM example in the UG Academic Rules and Regulations is `22357010013` (B.Tech Civil Engineering, 2023, roll 0013). It demonstrates level `2`, school `57`, programme `01`; it does not provide a complete mapping catalogue for every school/programme/level. The code intentionally refuses to generate a JSPM PRN if a mapping is missing rather than guessing.

### Configure mappings

Authenticated Admission Officer/Director/University Admin with `admissions.enrollment.approve` permission can use:

- `GET /api/admissions/prn-mappings`
- `PUT /api/admissions/prn-mappings`

Example payload (replace source codes with the exact `programmes.level`, `schools.code`, and `programmes.code` values in the JSPM tenant):

```json
{
  "mappings": [
    {"mapping_type":"level","source_code":"UG","prn_code":"2","label":"Undergraduate"},
    {"mapping_type":"school","source_code":"<actual-school-code>","prn_code":"57","label":"School of Civil & Environmental Sciences"},
    {"mapping_type":"programme","source_code":"<actual-programme-code>","prn_code":"01","label":"B.Tech Civil Engineering"}
  ]
}
```

Level codes are one digit; school and programme codes are two digits. Obtain and enter the university-approved complete mappings before enrolling the first JSPM student. The source regulations/example do not justify inventing codes for other programmes.

## API additions

- `POST /api/admissions/applications/{id}/prepare-student-fee-payment`
- `GET /api/admissions/prn-mappings`
- `PUT /api/admissions/prn-mappings`

All routes are institution-scoped and protected by the existing admission enrolment permission.
