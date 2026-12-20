# Task tracker

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: 01_requirements.md, 02_domain-and-rules.md, 03_architecture.md, 04_database-schema.md, 05_api-and-pages.md, 06_content-copy.md, ../DESIGN.md  
> Read this when: Choosing the next task, reviewing a phase, or recording progress

Status values are `[ ]` not started, `[~]` in progress, and `[x]` done.

## Schedule

One builder or coding agent implements the release in sequence. The project owner reviews each phase against its gate. Estimates are working days of implementation effort from kickoff. The total is 16.5 working days, with time for review feedback and deployment access scheduled separately.

## Working rules

- Take the next task whose dependencies are done. Keep each change focused and record its verification with the task status.
- Use synthetic data for local work and previews. Import the approved roster through the private production command in T-16.
- Review the working result at each phase gate. A behaviour change goes into its owning spec before the related task is changed.

## Phase 0: Application foundation

| ID | Task | Refs | Depends on | Days | Done when | Status |
|---|---|---|---|---:|---|---|
| T-01 | Scaffold the Next.js application and Academic Ledger shell | `03_architecture.md`, `DESIGN.md` | — | 0.5 | The TypeScript app starts locally, loads Tailwind and the design tokens, and passes lint, type checking, and the production build. | [x] |
| T-02 | Add PostgreSQL migrations and seed commands | F-01, BR-01, BR-03, `04_database-schema.md` | T-01 | 1.0 | A fresh database accepts all migrations. The curriculum seed has 21 modules, 21 offerings, and the approved credit totals. Separate commands support synthetic data and importing only eligible index numbers. | [x] |
| T-03 | Add Credentials sign-in, session checks, and admin bootstrap | F-01, F-06, BR-02, BR-09, NFR-02 | T-02 | 1.5 | Synthetic student and admin accounts can sign in and out. The root route sends them to the appropriate page. Role checks and shared sign-in throttling work, and repeated bootstrap creates one initial admin. Verify password boundaries against both sign-in entry points and initial admin provisioning. | [x] |
| T-04 | Set up build checks and a synthetic Vercel preview | `03_architecture.md` | T-03 | 0.5 | Lint, type checks, and build run in the release workflow. A preview uses separate secrets and a synthetic Neon database. The preview sign-in works. | [~] |

**Gate.** A clean environment can migrate, seed, build, and sign in with each synthetic role. Review the authenticated shell at desktop and mobile widths.

- **T-01 verification.** Local development served `/sign-in` successfully. Lint, route type generation, TypeScript checking and the production build succeeded.
- **T-02 verification.** On fresh PostgreSQL 18 databases, ran both migrations and confirmed a rerun applied none. Seeded and checked 21 modules, 23 offerings, 15/18/23 credits, a full synthetic grade set and Argon2id hashes. The roster command rejected a duplicate and imported 200 generated indices idempotently. Verified the runtime role can insert snapshots and lacks their update and delete privileges.
- **T-03 verification.** Signed in and out as both synthetic roles and verified access denials, session identity, and role-specific landing pages. Both sign-in entry points rejected 7- and 129-code-point passwords and accepted 8 and 128, including Unicode and spaces. Verified admission across two local server instances, retry after expiry, and one standalone admin after repeated bootstrap. Bootstrap verified the same four length boundaries.
- **T-04 verification.** The release workflow is configured. A clean copy passed `npm ci`, lint, type checking, automated tests and the production build without environment files. Browser verification passed at 320, 390, 768, 1024 and 1440px on the clean build, including keyboard operation of the mobile menu. A temporary Neon project accepted the migrations and synthetic seed. The project owner will deploy the Vercel preview and the hosted sign-in check remains pending. Phase 1 follows the Phase 0 gate review.

## Phase 1: Registration and private results

The project owner authorised local Phase 1 work while handling Vercel deployment separately. T-04 remains in progress for hosted verification.

| ID | Task | Refs | Depends on | Days | Done when | Status |
|---|---|---|---|---:|---|---|
| T-05 | Build roster-checked registration with grade entry | F-01, F-02, F-03, BR-01, BR-03, BR-04 | T-04 | 1.5 | Show the rank-list visibility notice before submission. An eligible index can create an account with 21 module entries, including explicit Awaiting result selections. Unknown and duplicate indices fail safely, concurrent claims produce one account, and missing or invalid entries leave no partial registration. Verify password boundaries, shared throttling across instances, and retry after expiration. Confirm a 200-attempt registration burst from one trusted source fits the initial budget. | [x] |
| T-06 | Implement and verify GPA calculations | F-02, BR-03, BR-06 | T-02 | 1.0 | Cover grade points, zero-point grades, excluded credits, shared modules, equal semester weighting, exact values, and unavailable SGPAs and CGPAs. Verify display rounding immediately below, at, and above an exact midpoint, including `2.665` to `2.67`. Verify one unreleased shared result withholds both affected semester GPAs while retaining an unaffected semester GPA. | [x] |
| T-07 | Build the private dashboard and grade editing | F-02, BR-02, BR-03, BR-04, BR-06, NFR-02 | T-05, T-06 | 1.0 | A student sees their grades, unreleased results, and available GPAs. While Open, saving a newly released or corrected grade recalculates the affected metrics. Restrict result entries to their owner. Verify that a second tab with the old revision cannot overwrite the first tab's correction and can reload the saved grades. | [x] |

**Gate.** A rostered test student can register while a shared-module result is unreleased, sign in, and enter its grade. Verify both affected SGPAs, CGPA, and result ownership.

- **T-05 verification.** Two local instances shared the registration throttle. All 200 burst requests reached roster validation, an exhausted window rejected a request, and expiry admitted a retry. Missing and duplicate modules and 7- and 129-code-point passwords failed without a partial account. Both accepted password boundaries passed validation. Concurrent claims produced one account with 21 grade rows.
- **T-06 verification.** Automated tests covered zero-point and excluded grades, exact credit weighting, equal semester weighting, the effects of an unreleased shared result, and values immediately below, at, and above the display midpoint.
- **T-07 and local gate.** A synthetic student signed in while a shared result was unreleased. Entering it updated Semester 1 to 3.35, Semester 2 to 3.34 and CGPA to 3.33. Semester 3 stayed at 3.30. Verified result ownership, stale-tab recovery and closed-cohort write guards. Reviewed mobile and desktop renders and checked reflow at 320, 390, 768, 1024 and 1440px. Lint, type checking, automated tests and the production build passed.

## Phase 2: Live rankings and stream preferences

The project owner approved Phase 1 and authorised local Phase 2 work. Vercel deployment remains with the project owner.

| ID | Task | Refs | Depends on | Days | Done when | Status |
|---|---|---|---|---:|---|---|
| T-08 | Implement stream selection scores and allocation rules | F-04, BR-06, BR-07 | T-06 | 1.5 | Tests cover each stream's scoring formula and capacity, undersubscribed streams, Main fallback, exact cutoff ties, and unavailable scores. Verify an unreleased grade withholds only the selection scores that use that grade. | [x] |
| T-09 | Add the single stream choice and live placement estimate | F-04, BR-04, BR-05, BR-07 | T-07, T-08 | 0.5 | A student can select or replace one stream while Open. The dashboard reflects the latest accepted preference and grade changes. | [x] |
| T-10 | Build the cohort ranking view and shared identity projection | F-03, F-04, BR-02, BR-06, BR-07, BR-08, NFR-02, NFR-03 | T-09 | 1.5 | Each of the four GPA criteria shows the matching ranks and order. Tied scores use competition ranking, the viewer row says **You**, and disabled identifiers are absent from responses. Stream labels pair colour with text. | [x] |
| T-11 | Add admin visibility settings and promotion | F-03, F-06, BR-08, BR-09, NFR-02 | T-10 | 1.0 | Admins can save the two shared visibility settings and promote a registered student. A promoted student can use both roles. Ordinary students are denied access to both admin operations. | [x] |

**Gate.** Compare live ranks and placements against a synthetic cohort with an oversubscribed stream, tied applicants, and an unavailable selection GPA. Verify distinct exact GPAs that display the same value have distinct ranks. Check all four combinations of the two visibility settings. With identifiers hidden, check that classmate rows say **Student** and the viewer row says **You**.

- **T-08 verification.** Automated tests covered all specialist formulas and capacities, a shared module’s credit split, undersubscription, Main fallback, cutoff ties, and unavailable scores. Exact fractions determined ranks throughout.
- **T-09 verification.** The synthetic student replaced their stream choice and retained one preference row. Releasing a CS grade changed their estimate from Pending to Cyber Security.
- **T-10 and gate verification.** An oversubscribed synthetic Cyber Security cohort produced an exact cutoff tie, an unavailable-score placement and Main fallback. Two GPAs displayed as 3.32 received distinct ranks. Verified all four metrics, all four visibility combinations in returned HTML, and the **Student** and **You** labels. Checked reflow at 320, 390, 768, 1024 and 1440px and reviewed desktop and mobile captures.
- **T-11 verification.** Verified both admin operations reject direct requests under a student session. Admin promotion was idempotent, and the promoted student used both roles in the same session. Lint, type checking, automated tests and the production build passed.
- **Final regression check.** The final build passed the Phase 1 and Phase 2 browser suites on separate fresh synthetic databases. Cohort ranking responses carried private and no-store cache directives.

## Phase 3: Closure and final publication

The project owner approved Phase 2 and authorised local Phase 3 work. Vercel deployment remains with the project owner.

| ID | Task | Refs | Depends on | Days | Done when | Status |
|---|---|---|---|---:|---|---|
| T-12 | Show readiness and support closing and reopening | F-05, BR-04, BR-09, BR-10 | T-11 | 0.5 | Admins review readiness counts before closing. If those counts change, require a fresh review. While Closed, block registration and submission writes, and show Closed states. Reopening resumes writes, preserves accepted submissions, and restores Open views. Test a write racing with closure and reject stale admin controls. | [x] |
| T-13 | Preview and publish the final snapshot atomically | F-05, BR-07, BR-09, BR-10 | T-12 | 1.5 | Admins can review placement and Pending totals for the current closure. A single transaction publishes matching placements, exact GPAs, and all required ranks. Verify that reopened cohorts reject the previous preview after reclosure, that reopen versus publish allows only one transition, and that Published is terminal. Verify unavailable metrics, rollback on failure, and preservation of the first snapshot. | [x] |
| T-14 | Show final cohort and specialist stream lists | F-03, F-05, BR-07, BR-08, BR-10, NFR-02, NFR-03 | T-13 | 1.0 | Published views read the saved results. Each specialist list shows both GPAs, and switching criteria changes the displayed ranks and order. Main shows CGPA. Shared visibility applies across every list without changing published values. | [x] |

**Gate.** Rehearse Open → Closed → Open → Closed → Published. Verify stale counts and previews cause a refresh, the final preview matches the snapshot, and Published rejects reopening. Revisit the same snapshot after changing identifier visibility, verify pending placements, and check the rank switcher on desktop and mobile.

- **T-12 verification.** A student changed a readiness count while the Close dialog was open. Submission returned the updated counts and required a new confirmation. A preference write racing closure produced a consistent outcome, Closed disabled student writes, and reopening restored them. Verified keyboard cancellation and focus return.
- **T-13 verification.** An induced snapshot failure rolled back all publication rows and left the cohort Closed. Reclosing rejected the former closure’s actions. Competing reopen and publish requests committed one transition. The final preview matched 21 saved placements and 84 cohort metrics, including two cutoff-tie placements and one unavailable selection GPA. Published rejected further lifecycle changes.
- **T-14 and local gate.** Verified the published dashboard, cohort and specialist views, both specialist rankings, Main’s fixed CGPA, empty and unknown stream states, unavailable scores, and keyboard selection on mobile. Reflow passed at 320, 390, 768, 1024 and 1440px. Changing visibility removed identifiers from all final ranking responses while preserving the stored ranks and placements. Lint, type checking, automated tests, the production build and the Phase 2 browser regression passed.

## Phase 4: Release verification and launch

The project owner approved Phase 3 and authorised local Phase 4 verification on 2026-12-18. Vercel preview verification and the production launch remain with the project owner.

| ID | Task | Refs | Depends on | Days | Done when | Status |
|---|---|---|---|---:|---|---|
| T-15 | Verify the complete release with a synthetic 200-student cohort | F-01–F-06, NFR-01–NFR-03, `03_architecture.md`, `DESIGN.md` | T-14 | 1.5 | Complete the student and admin flows on the Vercel preview. Check all seven pages, keyboard access, the design viewport targets, long names, empty and error states, and direct permission checks. Confirm the 200-student rankings display correctly. | [~] |
| T-16 | Deploy production to Vercel and open registration | F-01, F-06, BR-01, `03_architecture.md`, `04_database-schema.md` | T-15 | 0.5 | Production uses its own Neon database and secrets. Migrations run successfully, the private allowlist import loads the approved 200 entries, and one initial admin signs in. Verify cohort status, production health, and the release revision before opening registration. | [ ] |

**Gate.** Review the preview verification results and production readiness. After opening registration, confirm the student registration page and admin sign-in are reachable and check for deployment errors.

- **T-15 local release verification (2026-12-18).** A clean install passed lint, route type generation and TypeScript checking, all eight automated tests, and the production build. Playwright in Microsoft Edge exercised all seven routes against the production build, including direct permission denials, keyboard controls, 320/390/768/1024/1440px reflow, a long student name, an empty specialist list, and validation and publication error states. Sign-in, registration, grade editing, visibility and promotion regressions passed, including the shared 200-attempt registration throttle check.

- **T-15 cohort results.** The synthetic cohort had 200 eligible and registered students and 4,200 grade entries. All four live rankings displayed 200 students and matched the published rank, GPA, and order. The publication preview matched one snapshot with 200 results and 800 cohort ranks. It assigned 181 to Main, 15 to Cyber Security, and one to ICE. Two students were Pending at the cutoff and one had an unavailable selection GPA. Lifecycle races, rollback, and post-publication identifier removal passed. Hosted Vercel verification for T-04 and T-15 remains pending.

- **T-15 approved follow-up.** The private dashboard shows provisional semester and current GPAs from saved results when their complete counterparts are unavailable. Registration and grade editing accept Medical absence as a zero-point result with the module credits included. Rankings and placement use the existing formulas with complete metrics. Verified migration 003 on an existing synthetic schema and confirmed a retry applied no migrations. Lint, type checking, nine automated tests, and the production build passed. Edge verified Medical absence registration and editing, provisional GPA reflow, and the 200-student ranking and publication regression. Apply migration 003 to Preview and Production before deploying this revision.

- **T-15 specialist GPA display.** The student dashboard shows Cyber Security, ICE, and DSE selection GPAs and explains each calculation even when the student has no stream preference. The dashboard and allocation reuse the same score calculation. The nine automated tests, lint, and production build passed. Verified the private panel and an unavailable DSE score in Edge at all five design widths. No database migration is needed for this display.

- **T-15 Current GPA explanation.** The student dashboard shows the equal-weight formula beneath the three semester GPA rows and explains how unrounded inputs are used. Lint, nine automated tests, and the production build passed. Verified the dashboard in Edge at all five design widths.

- **T-15 revised curriculum.** At the project owner's request, EL1030 now contributes 2 credits in Semester 2 and CS2953 contributes 3 credits in Semester 3. Semester totals are 14, 17, and 25 credits. Verified the upgrade and idempotent retry on the local synthetic database, fresh migration and seed, preservation of prior Published offerings, rejection of an old Closed curriculum until reopen, dashboard and grade editor placement, and the 200-student ranking and publication regression. Apply migration 004 before deploying to Preview or Production.

- **T-15 live stream rankings.** While Open, the Rankings page links to four separately ranked lists based on estimated placement. Pending students are shown in the cohort list. A 200-student browser regression verified that all four live stream lists matched their published rows for every available criterion and were held back while Closed. Also verified all four live lists and criterion switching on the running local app. Lint, nine automated tests, and the production build passed. No database migration is needed for this change.

- **T-15 stream counts.** Added a linked student count table above the cohort and individual stream rankings. Counts follow estimated placements while Open and the saved assignments after publication. The 200-student browser regression checked each displayed stream count against its live and published list for all ranking criteria. Lint, all nine automated tests, and the production build passed.

- **T-15 stream tabs.** Replaced the stream count table with four linked tabs that retain the counts and indicate the current stream. Verified keyboard navigation, browser Back, the mobile and desktop layouts, 200% zoom reflow, and the 200-student live and published ranking regression. Lint, nine automated tests, and the production build passed.

- **Admin-only Preview provisioning.** Applied all four migrations and the curriculum seed on a separate Neon Preview branch in Singapore. Verified one standalone admin and zero roster entries, student grades, or preferences. A local Next.js smoke test against Neon confirmed admin sign-in and registration closed in Setup. The Vercel Preview environment variables and deployment are still pending. The synthetic hosted release gate remains separate.

- **T-16 local rehearsal.** A separate fresh database accepted both migrations, the curriculum seed, a generated 200-index import, and one standalone admin. Migration, import, and bootstrap retries succeeded. The documented launch statement moved Setup to Open and incremented the revision once. Production deployment, private roster import, hosted admin sign-in, and opening registration remain pending. See [Manual production launch](../README.md#manual-production-launch).

## Backlog

| ID | Deferred item | What it blocks |
|---|---|---|
| D-01 | Future-semester grade entry from Semester 4 onward | Later-semester entry workflow and decisions about how later results affect GPA and rankings. |
