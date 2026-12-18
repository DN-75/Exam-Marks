# CSE 24 Stream Placement Estimator

> Status: Approved  
> Last reviewed: 2026-12-17  
> Audience: People. Coding agents: read the other specs in `docs/`.

## 1. What we are building and why

This web app helps the University of Moratuwa CSE 24 batch understand its academic standing and estimate Semester 4 stream placements. Students enter their letter grades for the first three semesters, which are shared across streams, and compare their semester and current GPAs within the cohort.

The app supports the 200 students on the approved roster. Students can see their available GPAs and cohort ranks, along with their estimated stream placement. Estimates use the grades and preferences submitted by participating students. The published lists are a fixed record of the app's results, and all placements remain unofficial.

## 2. Who uses it

**Students** register with their name, index number, and password. They submit their grades, select one stream preference, and sign in with their index number and password to see their results and the cohort rankings.

**Admins** handle the cohort coordinator's work. The app starts with one admin account. Admins can give other registered users admin access, review readiness counts, close or reopen submissions before publication, and publish the final cohort and stream rank lists as a fixed snapshot.

## 3. Feature tour

1. **Register and sign in (F-01).** Registration is limited to the 200 index numbers beginning with `24` in the batch workbook. Each eligible index number can register one account. After registration, students use their index number and password to sign in. [Batch workbook](<../CSE 24 - Student details Form.xlsx>)
2. **Enter grades and see GPA (F-02).** During registration, students enter a result for each subject in Semesters 1–3. The app accepts the university's full set of grade codes (`A+`, `A`, `A-`, `B+`, `B`, `B-`, `C+`, `C`, `C-`, `D`, `F`, `I-we`, `I-ca`, `N`, and `W`). It calculates a Semester GPA for each semester and a Current GPA (CGPA) through Semester 3. Each student's subject grades are private. [Curriculum](<../CS Main Intake 2023 onwards.pdf - Document Management System- University of Moratuwa.pdf>) · [Performance criteria](<../BSc Eng Performance Criteria 202012_0.pdf>)
   Students can select **Awaiting result** for an unreleased grade. Any GPA or rank that depends on it stays unavailable unless they enter the grade before submissions close.
3. **View cohort rankings (F-03).** Signed-in students can see cohort ranks and GPAs by semester and by current GPA. Admins control two shared visibility settings for the full cohort list and all stream lists, one for names and one for index numbers. The registration notice explains what classmates can see. Index numbers are on by default and names are off. With both off, classmates' identifiers are hidden and their rows say **Student**. The signed-in student's row is highlighted as **You** in every view.
4. **Choose a stream and see live estimates (F-04).** Each student selects one of Data Science & Engineering (DSE), Cyber Security, Integrated Computer Engineering (ICE), or Main. The app follows the guide's stream criteria and seat limits of 72 for DSE, 16 for Cyber Security, and 25 for ICE. For DSE, the estimator averages the unrounded Semester 1 and 2 GPAs and compares the exact result at the cutoff. Students who choose Main or miss their chosen stream's cutoff go to Main. While submissions are open, estimates update as grades and preferences come in. [Published stream rules](<../Field Selection Rules.md>)
   For Cyber Security and ICE, the estimator uses one credit-weighted GPA across the relevant semesters for all `CS`-coded offerings, including Communication Skills.
5. **View the published results (F-05).** An admin reviews submission counts before closing and placement totals before publishing. They can reopen submissions while results remain unpublished. Signed-in students can view the final cohort rank list with color-coded stream labels. Specialist stream lists show both the stream's selection GPA and the Semester 3 CGPA. Students can switch between those criteria to see the corresponding ranks within the stream. Main uses the Semester 3 CGPA.
6. **Manage admin access (F-06).** An admin can promote a registered user to admin. Promoted admins can review readiness, close or reopen submissions, preview and publish final results, and grant admin access to other registered users.

## 4. System context

The same app serves students and admins. The roster controls eligibility, and the curriculum and grading rules supply the data for the estimates.

```mermaid
flowchart LR
  Student["Student"] -->|"Grades and one stream preference"| App["Stream placement estimator"]
  App -->|"GPAs, ranks, and estimated placements"| Student
  Admin["Admin"] -->|"Visibility, submission controls, and publication"| App
  Roster["Approved cohort index numbers"] --> App
  Rules["Curriculum, grading, and stream rules"] --> App
```

## 5. Architecture and technology choices

The browser uses one Next.js application on Vercel. The server checks permissions, calculates rankings, and reads and writes the database.

```mermaid
flowchart LR
  Browser["Student or admin browser"] --> App["Next.js application on Vercel"]
  App --> Auth["Auth.js Credentials"]
  App --> Rules["GPA, ranking, and placement rules"]
  App --> DB[("Neon PostgreSQL")]
  Auth --> DB
```

The project uses Next.js with TypeScript, Tailwind CSS, and deployment on Vercel.

| Database option | Decision | Why |
|---|---|---|
| Neon PostgreSQL | Selected | Fits the small cohort and resumes database compute on the next query after inactivity. [Neon pricing](https://neon.com/pricing) |
| Supabase PostgreSQL | Considered | Also fits the cohort. A low-activity Free project can require a manual restore. [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) |

| Sign-in option | Decision | Why |
|---|---|---|
| Auth.js Credentials | Selected | Supports index-and-password login and lets the app save the account and grades together. The app handles password hashing and verification. [Auth.js Credentials](https://authjs.dev/getting-started/authentication/credentials) |
| Better Auth | Considered | Supports username login. Its built-in username sign-up also requires an email value, which would need an internal mapping for this registration form. [Better Auth username setup](https://better-auth.com/docs/plugins/username) |

The starting estimate is USD 0 per month within the Neon Free and Vercel Hobby allowances, provided the app qualifies for Vercel's personal, non-commercial plan. Auth.js runs within the application. [Neon pricing](https://neon.com/pricing) · [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Auth.js](https://authjs.dev/)

## 6. Data model

Each student claims a rostered index number. A module can carry credits in two semesters while storing one result entry per student. That entry contains an official grade or records that the grade is still awaiting release. The published snapshot holds the placements and ranks for the cohort.

```mermaid
erDiagram
  ROSTER_ENTRIES |o..o| ACCOUNTS : identifies
  ACCOUNTS ||--o{ STUDENT_GRADES : submits
  ACCOUNTS ||--o| STREAM_PREFERENCES : chooses
  MODULES ||--o{ STUDENT_GRADES : receives
  MODULES ||--|{ MODULE_OFFERINGS : has
  COHORT ||--o| PUBLISHED_SNAPSHOTS : publishes
  PUBLISHED_SNAPSHOTS ||--o{ PUBLISHED_RESULTS : records
  ACCOUNTS ||--o| PUBLISHED_RESULTS : owns
  PUBLISHED_RESULTS ||--|{ PUBLISHED_COHORT_RANKS : contains
```

## 7. Status life cycle

Students can edit their submissions while the cohort is Open. Closing submissions pauses changes so admins can review the placement preview. Admins can reopen submissions for corrections before publishing a fixed snapshot.

```mermaid
stateDiagram-v2
  [*] --> Setup
  Setup --> Open: Initial launch
  Open --> Closed: Admin closes submissions
  Closed --> Open: Admin reopens submissions
  Closed --> Published: Admin publishes the snapshot
```

## 8. Key flows

After registering, a student can submit a stream preference and see their live standing while submissions are open.

```mermaid
flowchart LR
  Register["Enter account details and mark each grade or unreleased result"] --> Eligible{"Eligible index and valid module entries?"}
  Eligible -->|"Yes"| Account["Create student account"]
  Eligible -->|"No"| Review["Show registration feedback"]
  Account --> SignIn["Sign in with index number and password"]
  SignIn --> Preference["Choose a stream"]
  Preference --> Live["View live GPAs, ranks, and placement estimate"]
```

The final lists include pending placements when the selection score is unavailable in an oversubscribed stream or when an exact tie spans its cutoff.

```mermaid
flowchart LR
  Readiness["Admin reviews submission counts"] --> Close["Admin closes submissions"]
  Close --> Preview["Admin reviews placement totals and Pending reasons"]
  Preview --> Reopen["Admin reopens submissions for corrections"]
  Reopen --> Readiness
  Preview --> Publish["Admin publishes the fixed snapshot"]
  Publish --> View["Students view final cohort and stream lists"]
```

## 9. Page map

Students start on their dashboard and open stream lists from the cohort rankings after publication. Promoted students can also open the admin page from their student navigation.

```mermaid
flowchart LR
  Home["Start"] -->|"Guest"| SignIn["Sign in"]
  SignIn --> Register["Register"]
  Register -->|"Account created"| SignIn
  Home -->|"Student"| Dashboard["Dashboard"]
  Dashboard --> Rankings["Cohort rankings"]
  Rankings -->|"After publication"| Streams["Stream rankings"]
  Home -->|"Standalone admin"| Admin["Admin"]
  Dashboard -->|"Promoted student"| Admin
```

## 10. Timeline and team

One builder or coding agent implements the release in order. The project owner reviews each phase. The chart shows 16.5 working days of estimated implementation effort from kickoff. Review and deployment access have separate timing.

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat Day %d
  todayMarker off
  section Implementation
  %% The date is a chart anchor. The axis is relative to kickoff.
  Foundation (3.5 days) : p0, 2000-01-01, 84h
  Registration and private results (3.5 days) : p1, after p0, 84h
  Live rankings and stream preferences (4.5 days) : p2, after p1, 108h
  Closure and publication (3 days) : p3, after p2, 72h
  Release verification and launch (2 days) : p4, after p3, 48h
```

## 11. Decision history

| Date | Decision | Why |
|---|---|---|
| 2026-12-17 | Only admins can change name and index number visibility on the full rank list. | The project owner assigned control of the two settings to admins. |
| 2026-12-17 | Add a rank criterion switcher to published specialist stream lists. | Students can see how they rank by both their placement score and their Semester 3 CGPA. |
| 2026-12-17 | Apply the same visibility settings to cohort and stream rank lists. | Disabled identifiers stay hidden across ranking views. |
| 2026-12-17 | Use unrounded semester GPAs to calculate CGPA and compare exact values at the DSE cutoff. | The owner retained the estimator's approved precision convention. |
| 2026-12-17 | Use one credit-weighted selection GPA for Cyber Security and ICE, including all `CS`-coded offerings in the relevant semesters. | The owner retained the estimator's approved module and weighting conventions, including Communication Skills. |
| 2026-12-17 | Allow an explicit Awaiting result entry for standard modules and withhold affected GPAs and ranks. | Students can register before all results arrive. The release covers the standard module set. |
| 2026-12-17 | Reject saves from outdated grade forms and let students reload current grades. | An older tab cannot overwrite a correction already saved from another tab. |
| 2026-12-17 | Show readiness counts, allow reopening before publication, and preview placement totals and Pending reasons. | Admins can catch incomplete participation and correct a mistaken closure before freezing results. |
| 2026-12-17 | Explain ranking visibility at registration and label rows with hidden identifiers **Student**. | The owner kept index numbers visible by default and clarified what the visibility controls do. |
| 2026-12-17 | Require passwords of 8–128 characters and throttle registration attempts. | Set explicit length and attempt limits for the cohort release. |
| 2026-12-17 | Round exact GPA midpoints up for two-decimal display. | Use the same display value wherever a GPA appears. |
