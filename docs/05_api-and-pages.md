# API and pages

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: 02_domain-and-rules.md, 03_architecture.md, 04_database-schema.md  
> Read this when: Building a page, adding a server operation, or deciding which data can reach the browser

## Conventions

- Render page data from server-side reads. Use Next.js Server Actions for form submissions and the Auth.js handler for authentication endpoints. Check access inside each protected read and action. [Next.js server mutations](https://nextjs.org/docs/app/getting-started/mutating-data)
- Guest means an unauthenticated visitor. Student means a signed-in account linked to a roster entry. Admin means a signed-in account with the current admin role. A promoted student has both sets of permissions.
- Application actions return a typed success result or an error with `code`, a safe `message`, and optional `fieldErrors`, following `03_architecture.md`. Protected operations can fail with `AUTH_REQUIRED` or `FORBIDDEN`. Unexpected failures use `INTERNAL_ERROR`.
- GPA display values are two-decimal strings using the domain midpoint rule, or null when unavailable. Rank is a positive integer or null. Reads provide rows already ordered by the full calculated GPA for the selected criterion. Dates sent to the browser use ISO 8601.
- Both ranking views use BR-08. Rows carry `isViewer`, an opaque key scoped to the response, and only the name and index fields enabled by the admin. Return only projected fields to the browser, including when identifiers are hidden. Use one complete list per cohort metric or stream criterion at this cohort size.

## Authentication route

### GET and POST /api/auth/[...nextauth]

- **Roles:** Guests and signed-in accounts, according to the Auth.js operation.
- **Request and response:** Auth.js defines the credential callback, session, and sign-out contracts and manages the session cookie. Configure the Credentials provider to accept `loginIdentifier` and `password`. [Auth.js installation](https://authjs.dev/getting-started/installation) · [Auth.js Credentials](https://authjs.dev/getting-started/authentication/credentials)
- **Rules:** Apply the same credential length checks, verification, and sign-in throttling to every sign-in entry point. Student account creation uses `registerStudent`. BR-01, BR-02.

## Server reads

| Read | Roles and input | Result |
|---|---|---|
| `readRegistrationForm` | Guest. | Cohort status, the public module catalog, grade codes, Medical absence, and the Awaiting result option. Shared modules appear once for grade entry with both semester associations. |
| `readStudentDashboard` | Student. Resolve the subject of the read from the session. | Own result entries by module code, including explicit null for Awaiting result, semester GPAs, current GPA, ranks where available, a private `provisional` object with `current` and `semesters` values for calculable provisional metrics, selection GPAs for DSE, Cyber Security, and ICE calculated from the student's accepted grades, active preference, placement state, and submission status. Return null for `provisional` when no provisional metric can be shown. While Open, return `gradeRevision` from the same consistent read as the grade entries. While Closed and awaiting publication, show private GPA results and publication status. In Published, source final ranking and placement values from the snapshot. |
| `readCohortRankings` | Student. Optional `metric` is `sgpa_1`, `sgpa_2`, `sgpa_3`, or `cgpa_3`. Default `cgpa_3`. | Cohort status and selected metric. When Open or Published, return rows with the selected GPA, matching rank, assignment or pending reason, and the allowed identity fields. Include the student count for each estimated or published stream. In Published, include `publishedAt`. |
| `readStreamRankings` | Student. Required stream slug `dse`, `cyber-security`, `ice`, or `main`. Optional `criterion` is `selection_gpa` or `cgpa_3`. | Cohort status and, while Open, ordered rows for students estimated to place in the stream. When Published, return ordered rows from the saved stream assignment. Include the student count for each estimated or published stream. Specialist rows carry selection GPA and Semester 3 CGPA with the rank for the active criterion. Main rows carry CGPA and its rank. Apply BR-08 to identifiers. An unknown stream slug returns 404. |
| `readAdminControls` | Admin. | Cohort status, positive integer `statusRevision`, `closedAt`, `publishedAt` when applicable, and the two shared visibility settings. While Open, include readiness counts `rosterSize`, `registeredStudents`, `missingPreferenceStudents`, and `awaitingResultEntries`. While Closed, include a `publicationPreview` with `includedStudents`, `assignedCounts` keyed by all four stream values, and `pendingCounts` keyed by both pending reasons. If only the preview calculation fails, return a null preview with the current status and revision so Reopen remains available. Read the relevant counts and revision from one consistent view. |

When rank data is unavailable for the cohort's current status, return the status and an empty list. For an Open or Published stream with zero placements, return its status with zero rows. When an otherwise included student has an unavailable GPA for the active criterion, retain their row after ranked rows with rank null. Invalid query metrics or criteria fall back to the applicable default. Rank lists carry aggregate results, placement information, and permitted identifiers.

## Server actions

### registerStudent

- **Roles:** Guest.
- **Request:** Required `name` (string), `indexNumber` (string), `password` (string), and `grades` (list of `moduleCode` and `grade` pairs). Require exactly one pair for every approved module. Each pair must contain a `grade` field with an approved grade code, `medical_absence`, or explicit `null` for Awaiting result. Reject blank or missing fields and unknown or duplicate module codes.
- **Success:** Create the account and all 21 module records together. Navigate to `/sign-in`.
- **Errors:** `INVALID_INPUT` for incomplete or invalid fields, including passwords outside 8–128 characters. `REGISTRATION_UNAVAILABLE` covers ineligible and already registered indices. `SUBMISSIONS_CLOSED` covers registration outside Open. `RATE_LIMITED` covers exhausted registration attempts. Use `INTERNAL_ERROR` if the throttle cannot be checked.
- **Rules:** BR-01, BR-03, BR-04. Normalize the index. Apply both validation and registration throttling to direct action calls. Preserve non-password fields if the student retries after a limit.

### signInWithCredentials

- **Roles:** Guest.
- **Request:** Required `loginIdentifier` and `password` strings. Students use their index number and the standalone admin uses their provisioned identifier.
- **Success:** Auth.js creates the session. Navigate through `/` to the role's starting page.
- **Errors:** `INVALID_INPUT`, `INVALID_CREDENTIALS`, or `RATE_LIMITED`. Credential failure uses the same result for an unknown identifier and an incorrect password.
- **Rules:** BR-02 and the authentication section of `03_architecture.md`. Validate the password's length before verification, with the same behavior through the Credentials endpoint.

### signOut

- **Roles:** Signed-in accounts.
- **Request:** No fields.
- **Success:** Auth.js clears the session. Navigate to `/sign-in`.

### saveGrades

- **Roles:** Student.
- **Request:** Required `grades` list using the same complete module-code and grade pairs as `registerStudent`, and `gradeRevision` (positive integer) from the dashboard read used to open the form. Resolve ownership from the session.
- **Success:** Persist the accepted grade changes and increment the revision atomically. Refresh the dashboard with the new grade set and revision. Affected rankings use the new values on their next read.
- **Errors:** `INVALID_INPUT`, `SUBMISSIONS_CLOSED`, `GRADE_FORM_STALE`. Check closure before the revision comparison under the cohort lock. A revision mismatch while Open returns `GRADE_FORM_STALE` and preserves the saved grades. Require a fresh form read before another save.
- **Rules:** BR-02, BR-03, BR-04, BR-06, BR-07. Keep one entry per module code. Replace Awaiting result with its released grade while Open, and follow the domain's unavailable-metric rules for entries still awaiting a result.

### saveStreamPreference

- **Roles:** Student.
- **Request:** Required `stream`, one of DSE, Cyber Security, ICE, or Main. Resolve the student from the session.
- **Success:** Upsert the one active preference and refresh the dashboard's placement estimate. Subsequent ranking reads use the updated preference.
- **Errors:** `INVALID_INPUT`, `SUBMISSIONS_CLOSED`.
- **Rules:** BR-04, BR-05, BR-07.

### saveRankVisibility

- **Roles:** Admin.
- **Request:** Required booleans `showNames` and `showIndexNumbers`.
- **Success:** Store and return the updated settings. Both cohort and stream ranking reads apply the saved settings, including when serving a published snapshot.
- **Errors:** `INVALID_INPUT`.
- **Rules:** BR-08, BR-09. Visibility changes affect the identifiers returned to the browser. The published ranks and placements come from the same fixed snapshot.

### closeSubmissions

- **Roles:** Admin.
- **Request:** `statusRevision` and the four readiness counts reviewed on `/admin`.
- **Success:** Commit Open → Closed and return status, `statusRevision`, and `closedAt`.
- **Errors:** `INVALID_INPUT` for malformed inputs, `STATE_CONFLICT` for the wrong status or revision, and `READINESS_CHANGED` if any reviewed count differs. Refresh the controls and require review again.
- **Rules:** BR-04, BR-09. Serialize the transition against registrations and submission changes. Recheck the reviewed counts inside the transaction before closing.

### reopenSubmissions

- **Roles:** Admin.
- **Request:** `statusRevision` for the Closed state shown to the admin.
- **Success:** Commit Closed → Open, clear `closedAt`, and return status and `statusRevision`. Preserve existing registrations, grades, and preferences.
- **Errors:** `INVALID_INPUT` for a malformed revision and `STATE_CONFLICT` for the wrong status or revision. Refresh the admin controls from the current server state.
- **Rules:** BR-04, BR-09, BR-10. Serialize reopening against publication. The old preview and its revision expire on reopening.

### publishResults

- **Roles:** Admin.
- **Request:** `statusRevision` for the Closed state whose placement preview the admin reviewed.
- **Success:** Atomically publish the snapshot and return Published status, `statusRevision`, and `publishedAt`.
- **Errors:** `INVALID_INPUT` for a malformed revision, `STATE_CONFLICT` for the wrong status or revision, and `INTERNAL_ERROR` for a failed publication. After a conflict, require review of the current controls. A failed publish transaction leaves the cohort Closed and can be retried.
- **Rules:** BR-07, BR-09, BR-10. Verify the preview's revision under the cohort lock, use the same allocation rules as the preview, and include pending placements as defined by the domain rules. Subsequent reads use the existing snapshot.

### promoteStudent

- **Roles:** Admin.
- **Request:** Required `indexNumber` (string) for the registered student to promote.
- **Success:** Grant admin permissions and return confirmation for that index. Repeating the operation for a promoted student returns their existing admin status.
- **Errors:** `INVALID_INPUT`, `ACCOUNT_NOT_FOUND` for an index with no registered student account.
- **Rules:** BR-09, F-06. A promoted student continues to use the same account for student access.

## Navigation

| Role | Start | Navigation |
|---|---|---|
| Guest | `/sign-in` | Sign in and Register. |
| Student | `/dashboard` | Dashboard, Rankings, and Sign out. Stream lists are linked from Rankings while Open or Published. |
| Standalone admin | `/admin` | Admin and Sign out. |
| Promoted student | `/dashboard` | Student navigation plus Admin. |

Guests accessing a protected page go to `/sign-in`. Signed-in users without the required permission see an access-denied state with a link to their starting page. Route segments enforce access independently of navigation visibility. The shared Sign out control calls `signOut`.

## Pages

### /

- **Roles and purpose:** Route guests and signed-in users to the starting page in Navigation.
- **Calls:** Read the current Auth.js session and server-side role and student identity.
- **States:** Resolve the session before redirecting. If session resolution fails unexpectedly, show a retryable error.

### /register

- **Roles and purpose:** Guest registration and initial grade entry (F-01, F-02).
- **Calls:** `readRegistrationForm`, `registerStudent`.
- **Sections:** Name, index number, password, and grade inputs organized by semester. Show the rank-list visibility notice before submission. Each grade input includes a choice for an unreleased result. Shared results are entered once, with the semesters indicated.
- **Flow and states:** Load the catalog and show the form while Open. Preserve non-password inputs after validation errors. On success, go to `/sign-in`. Show a registration-unavailable state when registration is closed or the cohort has not opened. Signed-in accounts go to their starting page.

### /sign-in

- **Roles and purpose:** Guest sign-in for students and the initial admin (F-01, F-06).
- **Calls:** `signInWithCredentials`.
- **Sections:** Login identifier, password, and a registration link.
- **Flow and states:** Submit the credentials, show progress, and redirect after success. Show safe errors for invalid credentials or a rate limit. Signed-in accounts go to their starting page.

### /dashboard

- **Roles and purpose:** Student view for private grades, GPAs, ranks, and individual placement (F-02, F-03, F-04, F-05).
- **Calls:** `readStudentDashboard`, `saveGrades`, `saveStreamPreference`.
- **Sections:** Own results, Semester GPA and CGPA ranks, one stream preference control, selection GPAs with calculation explanations for all three specialist streams, and placement and cohort status. Show Awaiting result or Medical absence on the corresponding grade rows. Show Unavailable for affected complete metrics and show calculable partial values in the Provisional GPAs section. Under the three semester GPA rows, show how Current GPA gives each semester equal weight and uses the unrounded values. Use help that follows the cohort state.
- **Flow and states:** While Open, edit grades or replace the stream choice and refresh the displayed results. If a grade form is outdated, keep its unsaved values visible for reference until the student chooses to reload. Load the current saved entries and let the student review and reapply their changes before saving again. Show no submitted preference until the student chooses one, alongside any estimated Main placement. Grades and preference become read-only after closure. Show the published result when available, including any Pending reason. Handle unavailable scores, validation errors, and a concurrent closure.

### /rankings

- **Roles and purpose:** Student view of the full cohort ranks and placements (F-03, F-04, F-05).
- **Calls:** `readCohortRankings` with the selected `metric` query value.
- **Sections:** Cohort status, four GPA metrics, table, and four stream tabs with student counts while Open or Published. Mark the viewer's row as **You**. Stream labels pair text with the stream color.
- **Flow and states:** Default to Current GPA. Selecting another metric refreshes the displayed GPA, rank, and order. Show live results while Open, a waiting state between closure and publication, then the published snapshot. Handle loading, an empty cohort list, unavailable GPAs, and read errors.

### /streams/[stream]

- **Roles and purpose:** Student view of the final ranks and GPAs within one assigned stream (F-05).
- **Calls:** `readStreamRankings` with the path slug and optional `criterion` query value.
- **Sections:** Stream label, rank table, and switcher for specialists. Each specialist list shows both GPAs. Main shows CGPA. Use the shared visibility settings and highlight the viewer's row when present.
- **Flow and states:** Specialist lists default to Selection GPA. Switching criterion changes both the row order and the rank displayed for that criterion. Main uses Semester 3 CGPA. Show live groups while Open and saved groups when Published. Show a waiting state in Setup and Closed. Distinguish an empty stream from an invalid slug. Provide stream tabs with student counts to switch between stream lists while Open or Published. Handle loading and read errors.

### /admin

- **Roles and purpose:** Admin controls for visibility, submission readiness, closure, reopening, publication, and promotion (F-03, F-05, F-06).
- **Calls:** `readAdminControls`, `saveRankVisibility`, `closeSubmissions`, `reopenSubmissions`, `publishResults`, `promoteStudent`.
- **Sections:** Shared visibility settings, cohort status and readiness counts or publication preview, status actions, and a form to promote an existing student by index number.
- **Flow and states:** Show readiness counts while Open and include those counts in the Close confirmation. While Closed, show the aggregate placement preview, offer Reopen, and enable Publish after the preview loads. Provide a retry if the preview fails. Confirm Reopen and Publish. After publication, show the final status and timestamp. Refresh controls on stale counts or state conflicts, and allow retry after a failed publication. Show validation or access errors in the relevant operation.
