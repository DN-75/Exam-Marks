# Requirements

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: None  
> Read this when: Adding, changing, or reviewing a feature

> Review record: The project owner approved private provisional GPAs and zero-point Medical absence entries in the Phase 4 follow-up.

## Summary

The CSE 24 Stream Placement Estimator calculates GPAs, ranks participating students, and estimates Semester 4 stream placements from self-reported grades and preferences. Students see live estimates until an admin closes submissions. Admins can publish a fixed snapshot of the unofficial results.

## Scope

- **In scope.** One CSE 24 cohort, grades for Semesters 1–3, one stream preference per student, cohort and stream rank lists, and admin controls for closing and reopening submissions, publishing results, and granting admin access.
- **Out of scope.** Official university allocations and transcripts that substitute, add, or omit standard curriculum modules. An unreleased result for a standard module is supported.

## Features

| ID | Feature | Priority | Acceptance criteria |
|---|---|---|---|
| F-01 | Register and sign in | Must | An eligible student registers with their name, index number, a password of 8–128 characters, and the grade submission in F-02. Only the 200 index numbers beginning with `24` listed in the [batch workbook](<../CSE 24 - Student details Form.xlsx>) are eligible. Reject non-roster indices, duplicate registrations, and registration attempts over the configured limit. A registered student signs in with their index number and password. |
| F-02 | Enter grades and view GPAs | Must | Registration requires a grade, Medical absence, or an explicit Awaiting result selection for every standard Semester 1–3 module. Accept the university's full grading scale, including incomplete, concession, and withdrawal codes. Show each Semester GPA and Current GPA (CGPA) through Semester 3 when calculable. Withhold any complete GPA and rank that depends on an unreleased grade. Where a complete GPA is unavailable because of an unreleased result, show a labelled provisional GPA on the private dashboard when enough results are available. Count a Medical absence as zero points with the module credits included. Use the standard GPA and stream selection rules for rankings and placement. While submissions are open, a student can enter released grades or correct existing entries and see the affected GPAs recalculate. Reject a save from an outdated grade form and let the student reload the current grades for review. Individual subject grades and unreleased-result entries are visible only to their owner. |
| F-03 | View cohort rankings | Must | A signed-in student can see rank and GPA for Semester 1, Semester 2, Semester 3, and Current GPA. Only admins can change the **Show names** and **Show index numbers** settings shared by the full cohort list and all stream lists. By default, names are off and index numbers are on. Explain this default and what classmates can see before registration is submitted. Student-facing rank lists include only the classmate identifiers enabled by those settings. With both off, hide classmate identifiers and label those rows **Student**. The student's own row is highlighted and labeled **You**. |
| F-04 | Submit a stream preference and view live estimates | Must | A student can select exactly one of DSE, Cyber Security, ICE, and Main. While submissions are open, changing the selection replaces the previous preference. Live estimates reflect accepted grade and preference changes. The private dashboard shows the student's selection GPA for each specialist stream and explains each calculation. While Open, signed-in students can view a separate live ranking for each of the four estimated streams. The app applies the published stream criteria and seat limits. Students who choose Main or miss their chosen specialist stream's cutoff are placed in Main. |
| F-05 | Close submissions and publish results | Must | Before closing, an admin reviews registration, missing-preference, and unreleased-result counts. While Closed, the app rejects registrations and grade or preference changes. An admin can reopen submissions while the results remain unpublished, or review aggregate placement counts and Pending reasons and publish a fixed snapshot. Signed-in students can see the final cohort ranks with color-coded stream labels and the final rank and GPA within each stream. Specialist stream lists show both GPAs and provide a rank criterion switcher. Switching criteria updates the order and the displayed rank numbers. Revisiting the published results returns the same snapshot. |
| F-06 | Grant admin access | Must | The app starts with one admin account. An admin can promote an existing registered user to admin. The promoted user can close or reopen submissions, preview and publish results, change shared rank list visibility settings (F-03), and promote other registered users. The server rejects attempts to perform those actions without admin access. |

## Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-01 | Capacity | Support the 200 eligible student accounts and ranking submissions for the full cohort. |
| NFR-02 | Access control | Reject unauthenticated requests for rank-list data and enforce ownership and admin permissions on the server. |
| NFR-03 | Accessibility | Show a text label alongside each stream color so the stream can be identified without distinguishing colors. |

## Constraints

- Build the web app with Next.js and Tailwind CSS. Plan deployment on Vercel.
- Use the curriculum, grading criteria, and published stream rules supplied for this batch.

## Deferred

- **D-01. Future-semester grade entry.** Let students enter results for Semester 4 onward in a later release. This defers the entry workflow and decisions about how later results affect GPA and rankings.
