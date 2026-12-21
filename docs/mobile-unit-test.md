# OolaEdNerve Mobile — Unit and Integration Test Strategy

**Version:** 1.0  
**Framework:** Expo / React Native; testing libraries to be confirmed against installed Expo SDK  
**Status:** Target test strategy; do not imply a complete mobile test suite exists

## 1. Purpose

Define the verification strategy for the Expo mobile client. Mobile functionality must use the same API contracts, business rules and tenant authorization as the web client while providing device-appropriate interaction.

## 2. Current baseline and limitation

Project documentation records an Expo/React Native foundation, but describes mobile product functionality as deferred/scaffold-level. The current repository must be inspected to determine installed SDK, routes, screens, native dependencies and existing tests. This document therefore defines required coverage; it does not claim mobile tests are currently implemented or passing.

## 3. Test levels

- **Unit:** formatters, validation, navigation resolvers and pure business presentation helpers.
- **Component:** screen components, inputs, accessible controls, loading and error states.
- **Integration:** screens with navigation, secure storage and mocked API boundaries.
- **Device/E2E:** authentication, deep links, push notification handling, file selection/upload, payment handoff and session expiry on supported devices.
- **Compatibility:** supported Android/iOS versions, screen sizes, keyboard, accessibility and network conditions.

Use versions compatible with the installed Expo SDK. Prefer Expo-compatible package installation commands and consult documentation for that SDK.

## 4. Persona and navigation coverage

### Student
- Dashboard and pending actions
- Academics/timetable
- Attendance and alerts
- Examination schedule, hall ticket and results
- Finance: fee statement, outstanding dues, payment history and receipts
- Communication/notifications
- Student services, documents and certificates
- Profile, privacy and security settings

### Parent/guardian
- Verified linked-student selection (only if multiple links are approved)
- Payment information, fee statement and receipts
- Attendance and examination information
- Notifications and institutional communication
- Student information and approved services
- Sensitive health/other records only under explicit policy and consent

### Staff
- Only approved mobile workflows; avoid duplicating the entire admin console by default.

Navigation tests must verify role/permission filtering, deep-link protection, back navigation and empty states.

## 5. Security and device tests

- Store tokens in platform secure storage.
- Verify logout clears sensitive local state.
- Verify expired/revoked tokens return the user to safe authentication state.
- Verify no secret is embedded in app bundle or public environment variables.
- Verify deep links cannot bypass authentication or tenant scope.
- Verify notification payloads do not expose sensitive data on lock screens unless explicitly approved.
- Verify upload/download uses authenticated API routes.
- Verify network failures, offline state and retry behaviour.
- Test device permissions only when needed and explain why they are requested.

## 6. Finance and payment tests

- Display fee-head outstanding balance from authoritative API data.
- Do not derive a zero balance from missing fields or paid amount.
- Verify selected outstanding sum equals displayed rows.
- Prevent payment of fully settled fee heads.
- Handle gateway cancellation, timeout, duplicate callback, app background/resume and reconciliation.
- Display receipt only after authoritative confirmation.

## 7. Accessibility and usability

- Screen-reader labels and logical focus order.
- Dynamic text scaling and sufficient contrast.
- Touch targets suitable for mobile.
- Keyboard avoidance and form focus behaviour.
- Loading skeletons/progress and retry affordances.
- Consistent terminology with web app.

## 8. Execution and evidence

After confirming project tooling, document exact scripts from `package.json` and Expo configuration. A typical workflow may include:
```bash
npx expo-doctor
npx tsc --noEmit
npm test
npx expo start
```
These are examples only; use the actual scripts and installed toolchain. Device/E2E tests should record device model, OS, app build, backend environment, test account role and result.

## 9. Acceptance criteria

- Critical student and parent journeys have automated coverage.
- Navigation and deep links enforce authentication and permission requirements.
- Secure storage and logout behaviour are verified on real devices.
- Payment and document flows handle interruption and retry safely.
- Android/iOS smoke tests pass for supported versions.
- Accessibility and responsive layouts are checked.
- No mobile feature is marked complete solely because a route or scaffold exists.
