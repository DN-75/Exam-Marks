# Attack report

> Coding agents: do not read this file. It records review findings and sits outside the approved implementation specs.
> Date: 2026-12-17
> Reviewed independently: yes. The reviewer had no part in writing the specs in this conversation.
> Rated against: incorrect student ranking as the highest-impact failure. One 200-student cohort, one sequential builder, and no hard deadline beyond the documented effort estimate.

## Findings

| # | Rank | Verdict | State | Finding | Where |
|---|---|---|---|---|---|
| 1 | Blocker | Confirmed | Left by your choice | Roster eligibility does not verify who is claiming the student account | F-01, BR-01, `registerStudent`, T-05 |
| 2 | Major | Unverified | Fixed | The faculty's CGPA rounding sequence could reverse DSE cutoff order | F-04, BR-06, domain GPA rules, T-06 and T-08 |
| 3 | Major | Unverified | Fixed | The guide leaves the CS module set and score calculation under-specified | F-04, BR-07, domain CS module selection GPA, T-08 |
| 4 | Major | Confirmed | Fixed | Required grade rows cannot represent some legitimate transcripts | F-01 and F-02, BR-03, `registerStudent`, `saveGrades` |
| 5 | Major | Confirmed | Fixed | A stale full-form grade save can erase a newer correction | `saveGrades`, `student_grades`, T-07 |
| 6 | Major | Confirmed | Fixed | Closure can freeze an incomplete cohort without showing who or what is missing | BR-04 and BR-10, `readAdminControls`, `closeSubmissions`, T-12 and T-13 |
| 7 | Major | Confirmed | Left by your choice | There is no specified account recovery or way to withdraw admin access | F-01 and F-06, BR-09, architecture authentication, `promoteStudent` |
| 8 | Major | Confirmed | Fixed | The default index display and “Anonymous student” copy overstate practical privacy | F-03, BR-08, ranking projections, shared and registration copy |
| 9 | Major | Confirmed | Fixed | Password acceptance and verification workload have no defined bounds | Architecture authentication, `registerStudent`, `signInWithCredentials`, `/register` copy |
| 10 | Major | Confirmed | Left by your choice | Production migration, rollback, and database recovery lack an operator handoff | Architecture deployment, schema migration order and grants, T-16 |
| 11 | Major | Confirmed | Left by your choice | Student data has no defined end-of-life or production hosting privacy check | Requirements scope, schema conventions, architecture deployment, T-16 |
| 12 | Minor | Confirmed | Fixed | Display rounding has an unspecified midpoint rule | Domain GPA precision, API conventions, ranking precision copy |
| 13 | Minor | Confirmed | Left by your choice | The release gate leaves screen-reader behavior unverified | NFR-03, `DESIGN.md` accessibility, T-15 |

**Total** — 1 Blocker, 10 Majors, 2 Minors. Eleven confirmed and two unverified. Eight findings addressed in the specs, five left by the owner's choice.

### 1. Roster eligibility does not verify the claimant

F-01 and `registerStudent` accept a roster index, a self-entered name, a new password, and grades. BR-01 and the unique account constraint ensure the first accepted claim wins. If somebody else claims an eligible student's index first, the student cannot register and the account's reported grades can count under that student's index. The default ranking visibility also makes indices available to classmates. The only credential proof in BR-02 happens after the claimant has chosen the password. No approved source, route, or operator task verifies the claimant or restores an incorrectly claimed index.

**Proposed resolution.** Require a single-use invitation delivered through an existing verified cohort channel and consumed atomically with registration. Confirm that the operator can privately distribute invitations and handle reissues. If that channel is unavailable, use operator-verified enrollment. Test that possession of an index alone cannot create an account, one invitation yields one account, and a disputed claim can be contained before it affects a publication. This changes F-01 and BR-01, then the schema, API, copy, and T-05/T-16. [Requirements](01_requirements.md#features) · [Domain rules](02_domain-and-rules.md#business-rules) · [Registration contract](05_api-and-pages.md#registerstudent)

**Owner decision, 2026-12-17.** Keep index-only registration as approved. An incorrect claim can still block the rostered student and put inaccurate grades into the rankings under their index.

### 2. The CGPA rounding sequence can reverse DSE order — Unverified

The domain averages unrounded semester GPAs and ranks on exact values. Faculty clauses 4.4.3 and 4.6.2 specify two-decimal SGPA and equal semester weighting, respectively. The text leaves open whether those reported two-decimal SGPAs are the CGPA inputs and which precision the DSE selection process compares.

Using valid grades and the full 15- and 18-credit offerings, with a B for the shared EL1030 in both cases, student A can have SGPAs of `281/75` and `293/90` and student B `244/75` and `15/4`. The exact averages are about `3.501111` and `3.501667`, so B ranks higher. Averaging the two-decimal semester values gives A `3.505` and B `3.500`. A ranks higher before any subsequent rounding. Either choice can change the last DSE seat or the existence of a cutoff tie.

**Proposed resolution.** Before T-06/T-08, use an anonymised worked example with known CGPA and DSE order or written confirmation from the coordinator to settle the input and comparison precision. Keep the approved exact calculation as the estimator's provisional rule until that decision. If no official comparison is available, label the estimator convention and add this reversal as a fixture for the chosen behavior. [Domain GPA rules](02_domain-and-rules.md#grade-scale-and-gpa) · [Faculty Performance Criteria, PDF page 12](<../BSc Eng Performance Criteria 202012_0.pdf#page=12>) · [Faculty publication index](https://www.uom.lk/eugs/performance)

**Owner decision, 2026-12-17.** Retain the exact calculation and document it as the estimator convention. The domain and human overview now explicitly state that the estimator averages unrounded semester GPAs and compares exact values for DSE cutoff order and ties. University practice remains unverified.

### 3. The CS selection score needs source confirmation — Unverified

The stream guide says “GPA for CS modules” and gives the semester ranges. The domain turns that into a single credit-weighted GPA across every `CS`-prefixed offering, including the two CS2953 Communication Skills offerings. The curriculum establishes that CS2953 is GPA-bearing and contributes 2 and 1 credits in those semesters. It does not establish that this module counts toward the specialist stream selection score or define how the university aggregates courses across semesters.

For an ICE example, student A has A in CS2953 and B in the other CS courses. Student B has C in CS2953, A in one three-credit CS course, and B in the others. The app formula puts A at about `3.111` and B at `3.000`. Excluding CS2953 puts A at `3.000` and B at `3.125`. That can change the last ICE seat. The same source gap affects Cyber Security.

**Proposed resolution.** Obtain the cited 9 September 2021 correction or one coordinator-verified worked example for each CS-based stream. Record the precise module set, handling of shared offerings, aggregation, and comparison precision. Label any owner-selected fallback as an estimator convention. The supplied guide also leaves exact cutoff ties and unavailable scores unspecified. The domain already resolves those cases for the estimator, so state their provenance when describing the published criteria. [Domain stream rules](02_domain-and-rules.md#stream-criteria-and-capacities) · [Stream guide extract](<../Field Selection Rules.md#stream-selection>) · [Stream Details, PDF page 3](<../Stream Details.pdf#page=3>)

**Owner decision, 2026-12-17.** Keep the approved formula and document it as the estimator convention. The domain and human overview specify one credit-weighted score across all relevant `CS`-coded offerings, including Communication Skills. University practice remains unverified.

### 4. Required grade rows cannot represent some legitimate transcripts

F-02 and the register/save actions require a grade for all 21 standard module codes. The faculty criteria allow exceptions to compulsory registration and permit additional or replacement modules under stated conditions. The grade scale treats `N`, `W`, `I-we`, and `I-ca` as recorded outcomes with specific meanings. If a student's transcript omits a standard module after an approved de-registration, or a shared-module grade has yet to be released, the student cannot complete registration honestly. Entering a substitute code such as `W` to pass validation misstates the academic record and can change the denominator or whom the ranking includes. Neither BR-03 nor the approved copy gives a supported alternative.

**Proposed resolution.** Decide whether the release supports nonstandard transcripts or covers only the standard module set. For a standard-only release, tell students what qualifies and give affected students an operator contact before they enter grades. If supporting missing results, define a separate registration/result state and when it withholds each affected GPA and rank. Avoid counting an unreported result as a zero or a withdrawal by default. Decide separately whether officially substituted GPA modules are supported. [Requirements](01_requirements.md#features) · [Domain shared modules and grade scale](02_domain-and-rules.md#modules-spanning-two-semesters) · [Faculty Performance Criteria, sections 3.3 and 4.3](https://uom.lk/sites/default/files/eugs/files/BSc%20Eng%20Performance%20Criteria%20202012_0.pdf)

**Owner decision, 2026-12-17.** Allow explicit Awaiting result entries for standard modules. Withhold only affected GPAs and ranks, preserve existing allocation rules for unavailable selection scores, and accept the official grade while submissions are Open. Nonstandard module sets remain outside this release, with that scope stated on the registration page.

### 5. A stale full-form save can erase a correction

`saveGrades` sends the full grade set. A student opens grades in two tabs. They correct Programming Fundamentals in the first tab, then correct Operating Systems in the second tab, whose copy still holds the previous Programming Fundamentals grade. Both saves can succeed in sequence and the second can revert the first. The cohort row lock and current-value storage make each save atomic, but the contract has no way to recognise an outdated form. A later close can lock in the wrong GPA and rank.

**Proposed resolution.** Include a grade-set revision in the dashboard read and save request. Compare it while holding the existing write lock and reject stale submissions with a reload-and-review message. Add a two-tab acceptance case that verifies a stale save preserves the first correction. [Grade save contract](05_api-and-pages.md#savegrades) · [Grade storage](04_database-schema.md#table-student_grades) · [Tracker](07_task-tracker.md#phase-1-registration-and-private-results)

**Owner decision, 2026-12-17.** Reject outdated grade forms and require a reload before the next save. The updated specs compare the form's revision under the cohort lock and save the grades and revision increment together. T-07 now requires verification with two tabs.

### 6. Closure can freeze an incomplete participant set

`readAdminControls` returns status, timestamps, and visibility. `closeSubmissions` needs only an admin and Open status. The confirmation says closure is permanent. It omits registered counts, submitted preference counts, and how many Main results will be defaults. The Closed state also offers no preview of final inputs or correction procedure. An admin can close while half the cohort is still registering or many students have yet to submit a preference, then publish a fixed snapshot in which those students are absent or silently counted in Main. The content spec explicitly supports an empty publication, so the current copy and API cannot be read as implicitly preventing it.

**Proposed resolution.** Decide what makes a cohort ready to close. Show `registered / 200`, explicit choices, missing preferences that will default to Main, and the effective cutoff time before close. Recheck any approved guard against the committed input set. After closure, show aggregate placement counts and Pending reasons before publish, name the operator responsible for discrepancies, and explicitly decide whether a mistaken closure can be reversed before publication. On student lists, show how many submissions the displayed ranking represents. Preserve the immutability of published values. [Lifecycle](02_domain-and-rules.md#cohort-submission-lifecycle) · [Admin contracts](05_api-and-pages.md#server-reads) · [Admin and empty-state copy](06_content-copy.md#admin)

**Owner decision, 2026-12-17.** Show registration, missing-preference, and unreleased-result counts before closure. Preview aggregate placement totals and Pending reasons after closure. Admins can reopen while Closed, preserve accepted submissions, and review a fresh preview after the next closure. The server rechecks readiness counts and rejects outdated lifecycle revisions. The host still decides when participation is sufficient. Published remains terminal.

### 7. Lost credentials and mistaken promotions have no recovery path

F-06 and `promoteStudent` grant a durable admin role. The schema has an `is_admin` flag, a password hash and a current-role check, but no supported recovery, disablement, or demotion operation. A student who forgets their password cannot restore access before close. A promoted student who leaves the project can still freeze or publish results, and a lost standalone admin credential can strand the cohort if no promotion has taken place. Auth.js Credentials leaves password recovery to the application. Its JWT session strategy needs server-side invalidation to end an existing session early.

**Proposed resolution.** Use an operator-verified recovery workflow, with a named contact and a way to reset credentials, end affected sessions, and revoke an accidental promotion without disabling ordinary student access. Preserve a recoverable operator account. Record who performed recovery and role changes, and verify that an already-open session loses admin privileges on its next protected request. [Authentication architecture](03_architecture.md#authentication-and-sessions) · [Promotion contract](05_api-and-pages.md#promotestudent) · [Auth.js Credentials](https://authjs.dev/getting-started/authentication/credentials) · [Auth.js session strategies](https://authjs.dev/concepts/session-strategies)

**Owner decision, 2026-12-17.** Keep the approved plan. A lost password can leave a student or the only admin locked out, and an accidental promotion has no supported revocation path in this release.

### 8. Hiding the identity fields cannot retract a previous disclosure

F-03 starts with index numbers visible. Registration copy explains grade entry, and dashboard copy promises private individual grades. Neither tells students before submission that their index, aggregate GPA, rank, and placement may be shared with the cohort. The API correctly strips disabled fields and uses response-scoped keys. A classmate who previously saw an identified list can still recognise some entries after an admin enables both hiding settings because the published scores and ranks remain fixed. The requirement and copy use “anonymously” and “Anonymous student”, which imply more protection than the stated controls provide.

**Proposed resolution.** Decide whether to start with both identifiers hidden. Before registration, say what classmates can see and who controls it. Describe hidden rows as having their identifiers hidden and make the limits of later visibility changes clear to admins. Keep server-side field projection and test all four settings on both list families. [F-03](01_requirements.md#features) · [Ranking API conventions](05_api-and-pages.md#conventions) · [Shared and registration copy](06_content-copy.md#shared-copy)

**Owner decision, 2026-12-17.** Keep index numbers on and names off by default. Add a before-submission registration notice explaining ranking visibility. Use **Student** when both identifiers are hidden and continue to use **You** for the viewer. Earlier identified views can still be recognised or retained by classmates.

### 9. Password inputs lack server-side bounds

The architecture specifies Argon2id and shared sign-in throttling. The action contract and copy require a password string and cover missing values, but give no minimum strength, maximum accepted size, or check before costly verification or registration work. A one-character password satisfies the written rules. An unusually large credential submission also has no application-level acceptance rule, and sign-in throttling leaves registration work unspecified. Weak student accounts can expose grades or allow later changes to ranking inputs. A weak promoted account can put the entire cohort's publication at risk.

**Proposed resolution.** Define the same server-side password policy for registration and operator-provisioned accounts. Use a minimum appropriate for single-factor passwords, allow long passphrases, reject known compromised choices, and set an explicit upper bound with no silent truncation. Bound enrollment verification work and test that a normal registration burst does not block legitimate students. NIST's single-factor guidance recommends permitting at least 64 characters and sets a 15-character minimum for systems following that standard. [Architecture](03_architecture.md#authentication-and-sessions) · [Registration and sign-in contracts](05_api-and-pages.md#server-actions) · [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver)

**Owner decision, 2026-12-17.** Use an 8–128 character length check and throttle registration attempts. The selected policy uses length without a list of common or compromised passwords. The operator-created admin uses the same length bounds. The launch default starts at 240 attempts per trusted source per five minutes, with room for a first attempt by the full 200-student cohort behind one connection. T-03 and T-05 cover the boundaries and throttle behavior.

### 10. The production runbook stops at a healthy first deploy

The architecture lists the application connection and Auth.js secret. The schema requires a separate migration owner and runtime role, but T-16 does not say how the operator obtains and uses the owner connection outside Vercel. The plan calls for dashboard monitoring and applying migrations before deployment. It omits a tested backup/restore procedure, a rollback compatibility check, and who responds. For example, if a data migration damages accepted records and the operator notices the next morning, Neon's Free plan provides a six-hour instant restore window. Restoring an old checkpoint after publication also needs a safeguard against reopening a cohort or replacing its published inputs.

**Proposed resolution.** Document the operator-only direct migration connection and runtime grants, designate the Vercel and Neon owners, and require a synthetic restore rehearsal before T-16. Cover backup timing and access, compatibility with the prior deployment, and verification of restored submission or snapshot counts and lifecycle status. Confirm the real hosting plan, quota response, and who can approve an upgrade. [Architecture deployment](03_architecture.md#environment-and-deployment) · [Schema migration order](04_database-schema.md#migration-order-and-seed-data) · [Neon pooling](https://neon.com/docs/connect/connection-pooling) · [Neon restore and quota limits](https://neon.com/docs/introduction/plans) · [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)

**Owner decision, 2026-12-17.** Keep the approved launch checklist and handle recovery if an incident occurs. A damaged database may lack a usable restore point, particularly if the problem is discovered outside the provider's recovery window.

### 11. Student data has no end-of-life policy

The schema links published rows to accounts, uses restrictive deletion, and permits snapshot reads indefinitely. The scope describes one cohort and the release gate ends after opening registration. If a student asks to remove their details after publication, the operator has no defined response, and a direct account deletion can conflict with the snapshot's foreign keys. The deployment checklist also does not cover production provider data controls. Vercel's current terms describe a model-training setting for Hobby and trial Pro content and allow the team to opt out. The account setting and the treatment of this app's transient grade traffic are unverified.

**Proposed resolution.** Have the project owner set a retention period, name the data contact, and define what happens to account details, grades, published displays, and backups at cohort archive. Decide how identity removal interacts with fixed rank values. Tell students who can view the results and how long they remain available. Before loading identifiable data, document the approved hosting account and its production data settings, including the model-training opt-out where applicable. [Requirements](01_requirements.md#scope) · [Schema conventions and publication](04_database-schema.md#conventions) · [Production tasks](07_task-tracker.md#phase-4-release-verification-and-launch) · [Vercel terms, section 3](https://vercel.com/legal/terms#3-your-content)

**Owner decision, 2026-12-17.** Keep the approved plan and let the operator handle retention and data requests as they arise. Identifiable results can remain available without a scheduled end date, and removal requests will be handled case by case.

### 12. Display rounding has an unspecified midpoint rule

The domain and API require two-decimal display and exact rank comparisons. If included offerings of 3, 3, and 2 credits have `C`, `A`, and `C-`, with other offerings excluded under the grade rules, the exact SGPA is `2.675`. Display rules can yield `2.68` under decimal half-up or `2.67` if a formatter rounds a binary approximation below the midpoint. The student's own dashboard and a published list can therefore display different numbers for the same result if they use different formatters.

**Proposed resolution.** Choose a two-decimal midpoint rule once, apply it directly to the exact GPA value, and reuse it for every displayed GPA. Add `2.675` and two display-equal but exact-unequal ranks to the fixtures. Treat this as a display decision and keep exact rank comparisons. [Grade scale and GPA](02_domain-and-rules.md#grade-scale-and-gpa) · [API conventions](05_api-and-pages.md#conventions)

**Owner decision, 2026-12-17.** Round exact midpoints up when formatting GPAs to two decimal places. Use one shared formatter and verify values around the midpoint. Continue to compare the exact GPA for ranks and cutoff ties.

### 13. Screen-reader behavior lacks an explicit verification gate

The design defines semantic desktop tables, labelled mobile lists, linked form errors, a modal focus sequence and announcements for criterion changes. T-15 requires keyboard and visual checks without naming a screen-reader run. If the specialist rank control updates while focus stays on the switcher, a keyboard test can pass even when a screen reader receives no updated rank context. A CSS breakpoint can also leave a duplicate table and mobile list in the accessibility tree while appearing correct visually.

**Proposed resolution.** Add a screen-reader smoke check to T-15 for grade error announcements, closure-dialog focus, and the ranking switcher and row labels at desktop and mobile widths. Verify the criterion change announces one current result and the inactive layout stays out of the accessibility tree. [Design accessibility](../DESIGN.md#accessibility-and-verification) · [T-15](07_task-tracker.md#phase-4-release-verification-and-launch) · [W3C accessibility checks](https://www.w3.org/WAI/test-evaluate/preliminary/)

**Owner decision, 2026-12-17.** Keep the keyboard and layout checks in the approved release checklist. Screen-reader behavior has no explicit release check.

## Rejected

| Finding considered | Why it is wrong |
|---|---|
| The plan accidentally averages semesters by credit volume. | Faculty clause 4.6.2 gives semesters uniform weight. The domain says to give “each semester equal weight.” The unresolved question is the precision of each input and cutoff comparison (#2). [Domain GPA rules](02_domain-and-rules.md#grade-scale-and-gpa) |
| The module catalog double-counts shared grade entries or credits. | Curriculum PDF page 3 lists 15, 18, and 23 GPA credits and displays EL1030 at 1+1 and CS2953 at 2+1. The domain specifies “one grade” for each shared module. The schema stores a grade by module code and the separate offering rows carry the correct split. [Domain curriculum](02_domain-and-rules.md#curriculum-used-for-grade-entry) · [Schema](04_database-schema.md#table-student_grades) |
| The allocation plan leaves a cutoff tie or an unavailable score undefined. | The domain explicitly says to mark every applicant in a cutoff-spanning tie Pending and leave its affected seats unassigned. It also defines Pending for unavailable scores in an oversubscribed stream, and automatic placement if everyone fits. Main fallback below a cutoff group is explicit. [Domain allocation rules](02_domain-and-rules.md#ties-at-a-specialist-stream-cutoff) |
| A student without a saved preference has no placement. | The dashboard API specifies “no submitted preference” alongside an estimated Main placement. The schema allows an absent row and the domain defaults to Main. The outstanding issue is showing this default clearly before admins close (#6). [Dashboard contract](05_api-and-pages.md#dashboard) · [Preference storage](04_database-schema.md#table-stream_preferences) |
| A race can accept grades after a committed closure or show half a snapshot. | The schema uses the same cohort row lock for grade writes and closure, and publication must insert all rows and change status “in the same transaction.” T-12 and T-13 explicitly require those cases. Stale writes while Open are a separate problem (#5). [Database write rules](04_database-schema.md#logic-in-the-database) · [Publication tracker](07_task-tracker.md#phase-3-closure-and-final-publication) |
| Disabled identifiers are still part of the ranking payload by design. | The interface says “Return only projected fields to the browser,” including when identifiers are hidden, and scopes row keys to a response. The real gap is what classmates can retain or recognise across views (#8). [API conventions](05_api-and-pages.md#conventions) |
| The listed Neon and Vercel free-tier limits have drifted. | Their current official docs confirm the specific compute, transfer, storage and function usage numbers quoted in Architecture. Verified 2026-12-17. Eligibility, runtime consumption and account settings remain project-specific. [Neon Free limits](https://neon.com/docs/introduction/plans) · [Vercel Hobby](https://vercel.com/docs/plans/hobby) |

## Verification and limits

- Traced the six Must features to server operations, pages or operator commands, and tracker tasks. Cross-checked lifecycle states, rank metric names, Main and Pending handling, visibility projections, and publication dependencies. The 16 task estimates add to the stated 16.5 implementation days. Delivery feasibility remains open without an actual kickoff date, builder availability, owner review turnaround and provider access.
- Read the human overview for consistency during the review. The owning specs supplied implementation evidence. Compared the Semester 1–3 curriculum by code and offering credits, the faculty grade scale and GPA clauses, and the local guide's three capacity figures. Checked the roster only for aggregate shape and uniqueness. It contains 200 unique values matching the approved index format. Individual rows and other workbook fields were outside the review.
- Verified provider documentation on 2026-12-17. Neon lists direct connections for migrations, accepts pooled application connections, and documents its free-tier restore window. `pg` supports checked-out client transactions. The current Auth.js integration table lists `next-auth` v5 as beta and v4 in maintenance mode. The specs leave the chosen compatible release open, so confirm the pin and the preview sign-in in T-03/T-04. [Neon connections](https://neon.com/docs/connect/connection-pooling) · [Neon Free limits](https://neon.com/docs/introduction/plans) · [node-postgres transactions](https://node-postgres.com/features/transactions) · [Auth.js integrations](https://authjs.dev/getting-started/integrations)

## Not checked

- The underlying 2021 stream correction and official worked selection results were unavailable. The live stream guide was inaccessible through the web tool, so the stream-policy check used the supplied PDF and Markdown extract. The real Vercel account's eligibility and data settings, production region/access, launch deadline, compliance obligations, peak load, and reports from real students remain unverified. The repository contains the plan, so runtime behavior, recovery rehearsals, and accessibility tests are future implementation checks.

## Review decisions and proposed housekeeping

**Housekeeping awaiting approval.** In the reading instructions in `AGENTS.md`, add “Coding agents should skip `docs/attack-report.md` during implementation.”

**Decisions.** The owner decided all 13 findings above. The owning specs and dependent docs reflect the approved changes. The two university calculation findings are resolved for the estimator by documented conventions. Official calculation practice remains unverified.

## Files reviewed

These hashes record the files at the initial review, before approved edits.

| File | `git hash-object` |
|---|---|
| `AGENTS.md` | `d7dfa40519554610ac1b37a46f4b7471cb649514` |
| `CLAUDE.md` | `a116a20228fe401cb7960e1486c47be4d5f6a779` |
| `Field Selection Rules.md` | `b9bb66aeae9d582d83ac16ab6ed79c977d3b8be8` |
| `docs/00_overview.md` | `e584904007360d82c4ae2ca1a91e922f42eee13d` |
| `docs/01_requirements.md` | `80b5125e87bb529af9aab3eb9b8889561009d536` |
| `docs/02_domain-and-rules.md` | `50953da67d5a06b92cf045f269adc65d71ffe2a6` |
| `docs/03_architecture.md` | `adebc89977999639982dde383784672c5e89da1b` |
| `docs/04_database-schema.md` | `935e3fc15d27659ef0af681a54a38d25704602bb` |
| `docs/05_api-and-pages.md` | `94c293a91e3be2a6b83d0600005837d14f079815` |
| `docs/06_content-copy.md` | `1c86b5279421ff67e12a476ebecf52bf18a07e6c` |
| `DESIGN.md` | `6cf2eaf8971f8f22ad72d2a2ff094dc433effcb1` |
| `docs/07_task-tracker.md` | `8c5181aae39d910329e2afc9d9f123cdbebcb4d8` |
| `BSc Eng Performance Criteria 202012_0.pdf` | `cb823cfa6883de0b8a511b774ee5c8afb2dac7dc` |
| `CS Main Intake 2023 onwards.pdf - Document Management System- University of Moratuwa.pdf` | `a5ab3cf00da27ad185f111b2fd6e2281912a7279` |
| `Stream Details.pdf` | `6a6c6447c139b81ef39133d93814074593020c59` |
