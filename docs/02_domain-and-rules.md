# Domain and rules

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: 01_requirements.md  
> Read this when: Calculating GPA, ranking students, validating submissions, or enforcing permissions and publication rules

## Glossary

| Term | Meaning |
|---|---|
| Cohort roster | The source of eligible student index numbers in F-01. |
| Module offering | One curriculum module in one semester, with the credits shown for that semester. |
| Semester GPA (SGPA) | Credit-weighted GPA for one semester. |
| Current GPA (CGPA) | GPA up to a selected semester, with equal weight for each semester. |
| Stream preference | The student's single choice of DSE, Cyber Security, ICE, or Main. |
| Stream selection GPA | A score calculated from the published criterion for one specialist stream. |
| Placement | The stream assigned by the estimator, with Main as the default general CSE path. |
| Published snapshot | The fixed record of the estimator's final ranks, GPAs, and placements. |

## Roles and permissions

Admin permissions are additional to the user's own student permissions if that account also belongs to a rostered student. Promotion grants the actions below and preserves the ownership boundary on subject grades.

| Action | Unauthenticated visitor | Student | Admin |
|---|---|---|---|
| Submit student registration and sign in | Yes, subject to BR-01 and BR-02 | — | — |
| Read an individual's subject grades | No | Own grades only | Own grades only, if applicable |
| Submit or change grades and stream preference | Registration grades only, subject to BR-01 and BR-04 | Own submissions, while open | Own submissions, if applicable, while open |
| View student rank lists | No | Yes | Yes when signed in as a rostered student |
| Change shared rank list visibility | No | No | Yes |
| Review readiness or preview placement totals | No | No | Yes |
| Close or reopen submissions, or publish results | No | No | Yes |
| Grant admin access to an existing registered user | No | No | Yes |

## Cohort submission lifecycle

| From | To | Trigger | Who | Effect |
|---|---|---|---|---|
| Setup | Open | Initial cohort launch | System | Registration and submissions are available. Live estimates use accepted submissions. |
| Open | Closed | Close submissions | Admin | After reviewing the current readiness counts, block registration and grade or preference writes. The accepted submissions are the inputs for the publication preview. |
| Closed | Open | Reopen submissions | Admin | Before publication, resume registration and grade and preference writes. Preserve all previously accepted submissions and invalidate the old publication preview. |
| Closed | Published | Publish final rank lists | Admin | Creates a single fixed snapshot from the current closure's accepted submissions. Published is terminal. |

### Readiness and publication preview

While Open, show admins how many rostered students have registered out of the eligible roster, how many registered students lack a saved preference, and how many standard module entries are Awaiting result. Count a shared entry once. Registrations with a missing preference default to Main. Confirm these counts against the accepted submissions before committing closure. Closure can proceed at any participation level after review.

While Closed, preview the total students included, the assigned count for each stream, and the Pending count by reason. Use the same closed submissions and rules for the preview and publication. Preview counts contain no student identities or individual result entries. After reopening, require a new closure and fresh preview before publication.

## Curriculum used for grade entry

Use the [2023 onward CSE curriculum](<../CS Main Intake 2023 onwards.pdf - Document Management System- University of Moratuwa.pdf>), PDF page 3. The listed modules are GPA-bearing. The estimator uses the project owner's revised semester assignments for Language Skills Enhancement and Communication Skills. The revised credit totals for Semesters 1, 2, and 3 are 14, 17, and 25 respectively.

| Semester | Code | Module | GPA credits |
|---|---|---|---:|
| 1 | MA1014 | Mathematics | 3 |
| 1 | CS1033 | Programming Fundamentals | 3 |
| 1 | ME1033 | Mechanics | 2 |
| 1 | MT1023 | Properties of Materials | 2 |
| 1 | CE1023 | Fluid Mechanics | 2 |
| 1 | EE1040 | Electrical Fundamentals | 2 |
| 2 | MA1024 | Methods of Mathematics | 3 |
| 2 | EE2094 | Theory of Electricity | 3 |
| 2 | EL1030 | Language Skills Enhancement | 2 |
| 2 | CS2023 | Data Structures and Algorithms | 3 |
| 2 | CS1040 | Program Construction | 3 |
| 2 | CS1050 | Computer Organization and Digital Design | 3 |
| 3 | MA2014 | Differential Equations | 2 |
| 3 | MA3014 | Applied Statistics | 2 |
| 3 | ME1823 | Fundamentals of Engineering Thermodynamics and Applications | 3 |
| 3 | CS2953 | Communication Skills | 3 |
| 3 | CS2033 | Data Communication and Networking | 3 |
| 3 | CS2043 | Operating Systems | 3 |
| 3 | CS2053 | Computer Architecture | 3 |
| 3 | CS3043 | Database Systems | 3 |
| 3 | CS3613 | Introduction to Artificial Intelligence | 3 |

### Curriculum changes during the cohort

The revised curriculum has 21 offerings and requires 21 results. Apply the revised credit assignments while the cohort is in Setup or Open. If a cohort is Closed under the previous curriculum, reopen it before applying the revision and close again to produce a fresh preview. A Published cohort retains its original offerings and snapshot.

### Unreleased module results

A student whose grade for a standard module has yet to be released selects **Awaiting result** for that module. All 21 entries are required. Awaiting result is a separate selection from a blank field, Medical absence, and every official grade code. The release only supports the standard module set.

A semester GPA or stream selection GPA is **Unavailable** if any module offering used in its calculation is awaiting a result. The CGPA is unavailable when any semester GPA it uses is unavailable. Only calculable metrics receive ranks. For example, an unreleased `EL1030` grade withholds Semester 2 GPA, the DSE selection GPA, and CGPA through Semester 3. Semester 1, Semester 3, and the CS-only scores can still use their own complete inputs. Apply the existing stream placement rules for unavailable scores.

Enter the official grade when it is released, while submissions are Open. If the grade is still awaiting release at the closure used for publication, the affected GPAs and ranks stay unavailable in the snapshot.

## Grade scale and GPA

Use [Performance Criteria](<../BSc Eng Performance Criteria 202012_0.pdf>), Table 1 and sections 4.3–4.6.

| Grade | Points | Registered credits included in GPA |
|---|---:|---|
| `A+`, `A` | 4.00 | Yes |
| `A-` | 3.70 | Yes |
| `B+` | 3.30 | Yes |
| `B` | 3.00 | Yes |
| `B-` | 2.70 | Yes |
| `C+` | 2.30 | Yes |
| `C` | 2.00 | Yes |
| `C-` | 1.70 | Yes |
| `D` | 1.00 | Yes |
| `F`, `I-we`, `I-ca` | 0.00 | Yes |
| `N`, `W` | — | No |
| Medical absence (`medical_absence`, estimator only) | 0.00 | Yes |

- **SGPA.** Divide the sum of points × credits by the sum of included credits for the semester. Report SGPA to two decimal places. If the sum of included credits is zero, the semester has no calculable GPA.
- **CGPA.** The estimator averages the unrounded SGPAs through the selected semester, giving each semester equal weight. Calculate CGPA through Semester 2 for DSE and through Semester 3 for the current cohort ranking. Use the exact DSE CGPA for cutoff order and ties. Averaging unrounded SGPAs is an estimator convention. If any semester required for that CGPA has no calculable SGPA, show that CGPA as **Unavailable**.
- **Medical absence.** Record a self-reported Medical absence as the estimator-only code `medical_absence`. It contributes zero grade points and its full GPA credits for each offering, using the credits assigned to its semester. This entry is visible only to the student. Use the existing GPA and selection formulas with this entry as a zero-point result.
- **Provisional GPAs.** If at least one result is awaiting release, calculate provisional semester GPAs from saved entries by skipping Awaiting result and applying the standard credit rules to the remaining offerings. Calculate provisional CGPA as the equal-weight average of available unrounded semester calculations through Semester 3. Show a provisional value only when its complete counterpart is unavailable and the provisional value is calculable. Keep provisional values on the private dashboard in all cohort states. Use complete metrics for ranks, selection, allocation, and publication.
- **Precision.** Keep full calculated precision through GPA calculations, rank comparisons, and cutoff tie checks. For display, round the exact value to the nearest hundredth, rounding exact midpoints up (`2.665` displays as `2.67`). Always display two decimal places. Scores that look identical after rounding can have different ranks.

## Stream criteria and capacities

When applicants exceed the capacity, the [published stream guide](<../Field Selection Rules.md>) uses the following criteria. Main is the default when a student chooses no specialist stream or their specialist preference cannot be filled.

| Stream | Capacity | Selection GPA |
|---|---:|---|
| Cyber Security | 16 | GPA for CS modules in Semesters 1–3. |
| DSE | 72 | CGPA through Semester 2. |
| ICE | 25 | GPA for CS modules in Semesters 2–3. |
| Main | General CSE path | No competitive seat selection. |

### CS module selection GPA

The private dashboard shows all three specialist selection GPAs using the student's saved grade entries and these same rules, regardless of preference or placement. The preview uses the accepted grades after closure. Published ranks and placements use the saved snapshot.

The `CS` prefix and a single credit-weighted score across the relevant semesters are estimator conventions for Cyber Security and ICE.

For Cyber Security and ICE, select every module offering whose code starts with `CS` in the stream's listed semesters, including Communication Skills (`CS2953`). Apply the grade table's credit inclusion rules. Divide the sum of grade points × credits across all included offerings by their total credits. Use each offering's semester-specific credits. The revised curriculum allocates all 3 credits for `CS2953` to Semester 3. If the total included credits are zero, the selection GPA is **Unavailable**.

### Cohort ranks with equal GPAs

Rank students on each cohort metric only when they have a calculable GPA for that metric. A student with unavailable CGPA still receives ranks for every semester with a calculable SGPA. A ranked student's place is one plus the number of students with a higher GPA on that ranking. Equal unrounded GPAs share a rank. For example, a tie for second produces ranks 1, 2, 2, and 4.

### Ties at a specialist stream cutoff

If a group with exactly equal unrounded selection GPAs spans the last available seat, assign the seats earned by applicants with higher scores and mark every applicant in the tied group as **Pending**. Leave the seats affected by the tie unassigned. Record the pending placements in the published snapshot and publish the other placements. Applicants below the tied group follow the usual Main fallback.

### Unavailable stream selection GPA

Determine whether a specialist stream is oversubscribed from the total number of applicants to that stream. If they fit within its capacity, assign them to their chosen stream. If they exceed capacity, use calculable selection GPAs to allocate seats and mark applicants with an unavailable selection GPA as **Pending**. Include those pending placements in the published snapshot and identify the unavailable selection GPA as the reason.

### Ranking within each stream

While Open, each stream list contains the students whose live placement estimate is that stream. A Pending estimate appears in the cohort rankings until the student has an estimated stream. While Closed, wait for publication before showing stream ranks. Once Published, each list contains the students assigned to that stream in the saved snapshot. DSE, Cyber Security, and ICE each show both their selection GPA and CGPA through Semester 3. The rank criterion defaults to **Selection GPA** and can be switched to **Semester 3 CGPA**. Each selection displays the order and rank numbers for that criterion within the stream. Main uses **Semester 3 CGPA** as its only criterion.

Apply the same competition ranking convention as the cohort lists, using the full GPA for the selected criterion. A student whose selected GPA is unavailable remains listed in their assigned stream with an unavailable GPA and no rank for that criterion. The published snapshot fixes the stream ranks for every applicable criterion.

## Business rules

| ID | Rule | Enforced in | Failure or rejection reason |
|---|---|---|---|
| BR-01 | Accept student registration only for a roster index defined in F-01 and allow one student account per eligible index. Enforce uniqueness even for simultaneous registration requests. | Server, database | Ineligible or already registered index |
| BR-02 | Authenticate registered students with index number and password. Keep subject grades, Medical absence, and Awaiting result entries restricted to the student who submitted them. Require a signed-in student for student rank-list data. | Server | Invalid sign-in or access denied |
| BR-03 | Require one entry per approved module code. Each entry is a supported official grade code, Medical absence, or an explicit Awaiting result selection. Use each module's listed semester and GPA credits. For grade edits, accept a save only when the form represents the latest accepted grade set. Preserve that set if the form is outdated. | Server, database | Missing or invalid entry or module code, or outdated grade form |
| BR-04 | Accept registration, grades, and preferences only while the cohort is Open. Reject writes while Closed or Published, including requests from sessions opened earlier. A successful reopening restores writes until the next closure. | Server, database | Submissions closed |
| BR-05 | Allow one active stream preference per student. Accept an edit as a replacement, using only the latest accepted choice in the next estimate. | Server, database | Invalid stream choice or submissions closed |
| BR-06 | Calculate student GPAs from accepted module grades using the credits and grade scale above. Recompute affected live rankings after edits while the cohort is Open. | Server | Invalid grade input or GPA unavailable |
| BR-07 | Calculate cohort and stream ranks using their ranking rules above. For an oversubscribed stream, consider calculable selection GPAs in descending order. Enforce capacity and apply the cutoff tie and unavailable GPA rules before sending applicants who rank below the cut to Main. | Server | — |
| BR-08 | Apply the visibility settings in F-03 when serving cohort and stream rank lists. Exclude disabled classmate identifiers from student-facing rank-list data. Mark the viewer's row as **You**. | Server, interface | Access denied when changing settings without admin permission |
| BR-09 | Permit admins to grant admin access to existing registered users. Check admin permissions before readiness and preview reads and whenever applying a visibility change, promotion, closure, reopening, or publication. | Server | Access denied or account unavailable |
| BR-10 | Require the current Closed state before publication. Build the fixed snapshot from that closure's accepted submissions. Serialize reopening and publication against the same state, and reject either transition using outdated controls. Publish the snapshot as a single operation so a failed attempt never exposes partial results. Published is terminal and later requests cannot replace the snapshot. | Server, database | Cohort state changed, close submissions first, publication failed, or already published |

## Shared validation

| Field | Format or rule |
|---|---|
| Index number | Six digits followed by a letter, matched against the eligible roster in F-01. |
| Password | At account creation, require 8–128 Unicode code points. Apply the same length check to the operator-created admin account and to credential verification. Preserve characters exactly as entered, including spaces. |
| Module result entry | One of the official grade codes in the grade table, Medical absence, or an explicit Awaiting result selection. Reject blank fields. |
| Stream preference | A single value from DSE, Cyber Security, ICE, or Main. |
| Visibility settings | Two independent shared on/off settings with the defaults in F-03. |

## Key flows

### Register and track a live estimate

1. A student submits identity, password, and a grade, Medical absence, or Awaiting result selection for each standard module. The app checks roster eligibility and validates the entries. An invalid submission creates no student registration.
2. The student signs in, enters a stream preference, and can enter released grades, correct grades, or change the preference while submissions are Open.
3. The app derives live ranks and placements from accepted submissions and applies the shared visibility settings before returning rank-list data.

### Close and publish results

1. An admin reviews the readiness counts and closes submissions. The server refuses registrations and grade or preference changes while Closed.
2. The admin reviews aggregate placement totals and Pending reasons for the current closure. If corrections are needed, reopen submissions and repeat the closure and review steps after accepting changes.
3. An admin publishes the results from the current closure. If publication fails, the cohort remains Closed and the admin can retry.
4. Students view the published cohort and stream rank lists with the admin's shared visibility settings applied. The values in the published snapshot stay fixed.

