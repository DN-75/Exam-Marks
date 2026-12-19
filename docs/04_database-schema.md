# Database schema

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: 02_domain-and-rules.md, 03_architecture.md  
> Read this when: Writing PostgreSQL queries, migrations, or seed data

## Conventions

- Use `snake_case` for tables and columns. Use UUIDs for internal account IDs and the approved roster's normalized index number as the key for student-owned records. The first release serves one cohort.
- Store timestamps as `timestamptz` and supply update timestamps on writes. Use the same grade codes and cohort statuses as `02_domain-and-rules.md`.
- Foreign keys use `RESTRICT` on delete. Grades and preferences hold the latest accepted values. The published snapshot preserves the final values. Sign-in and registration rate-limit counters expire.
- Store exact published GPA using an integer numerator and a positive integer denominator. A pair of nulls means **Unavailable**. Format scores for display after calculation. [PostgreSQL numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html)

## Enumerated values

| Field type | Values |
|---|---|
| `cohort_status` | `Setup`, `Open`, `Closed`, `Published` |
| `stream` | `DSE`, `Cyber Security`, `ICE`, `Main` |
| `grade_code` | Grade codes in the **Grade scale and GPA** table in `02_domain-and-rules.md`. |
| `pending_reason` | `cutoff_tie`, `selection_gpa_unavailable` |
| `cohort_rank_metric` | `sgpa_1`, `sgpa_2`, `sgpa_3`, `cgpa_3` |

## Table: cohort

Stores the submission state and shared rank list visibility settings for the single cohort.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `smallint` | No | 1 | Primary key. Check that its only permitted value is 1. |
| `status` | `cohort_status` | No | `Setup` | Transition according to the domain lifecycle. |
| `status_revision` | `integer` | No | 1 | Positive lifecycle revision. Increment once with every committed status transition, including opening after Setup. |
| `show_names` | `boolean` | No | false | F-03 setting. |
| `show_index_numbers` | `boolean` | No | true | F-03 setting. |
| `closed_at` | `timestamptz` | Yes | null | Set to the time of the current closure on transition to Closed. Clear it on reopening. It is required in Closed and Published, and null in Setup and Open. |

The primary key locates the row locked for submissions, closure, reopening, and publication.

## Table: roster_entries

Contains the approved index numbers eligible for self-registration.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `index_number` | `text` | No | — | Primary key. Six ASCII digits starting with `24`, followed by one uppercase ASCII letter. |

The primary key serves the eligibility lookup. The production import checks the approved set from F-01 before opening registrations.

## Table: accounts

Stores app credentials and identity. An admin may also have a student identity.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `id` | `uuid` | No | Generated UUID | Primary key and Auth.js session identity. |
| `login_identifier` | `text` | No | — | Unique normalized sign-in identifier. For students, it equals `student_index`. |
| `student_index` | `text` | Yes | null | Unique foreign key to `roster_entries.index_number`. Null for the standalone initial admin. |
| `display_name` | `text` | No | — | Name entered at registration or during initial admin setup. |
| `password_hash` | `text` | No | — | Encoded password hash from `03_architecture.md`. |
| `is_admin` | `boolean` | No | false | True for the initial admin or a promoted student. |
| `grade_revision` | `integer` | No | 1 | Positive revision of the student's full grade set. Used only for accounts linked to a roster index. |
| `created_at` | `timestamptz` | No | Current time | Account creation time. |

An account with a student index must use it as its login identifier. An account without a student index must be an admin and use an identifier outside the student index format. Use a partial unique index to allow one standalone admin row. The unique constraints support login lookup and one claim per eligible index. [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) · [PostgreSQL partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)

## Table: modules

Stores each distinct curriculum module that accepts a grade.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `code` | `text` | No | — | Primary key, using the curriculum's module code. |
| `name` | `text` | No | — | Curriculum title. |

## Table: module_offerings

Stores the GPA credits for a module in a specific semester. The two cross-semester modules each have two offering rows.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `semester` | `smallint` | No | — | Semester 1, 2, or 3 in this release. |
| `module_code` | `text` | No | — | Foreign key to `modules.code`. |
| `gpa_credits` | `smallint` | No | — | Positive credit count from the curriculum. |

Primary key (`semester`, `module_code`) supports loading a semester's module list and GPA credits.

## Table: student_grades

Stores one result entry per standard module and student. Shared modules have one row per student and use both semester offerings for GPA calculations.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `student_index` | `text` | No | — | Foreign key to `accounts.student_index`. |
| `module_code` | `text` | No | — | Foreign key to `modules.code`. |
| `grade` | `grade_code` | Yes | — | Accepted official grade code or the estimator's `medical_absence` code. Explicit null records an Awaiting result selection. |
| `updated_at` | `timestamptz` | No | Current time on insert | Last accepted grade write. |

Primary key (`student_index`, `module_code`) enforces one entry per code and supports loading a student's current results. Registration commits all 21 required rows with the account. A missing row is an invalid submission state and must never be treated as Awaiting result.

## Table: stream_preferences

Stores at most one submitted preference per student.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `student_index` | `text` | No | — | Primary key and foreign key to `accounts.student_index`. |
| `stream` | `stream` | No | — | Latest accepted choice. |
| `updated_at` | `timestamptz` | No | Current time on insert | Last accepted preference write. |

An absent row represents a student who has yet to submit a preference. The placement calculation applies the default in the domain rules.

## Table: published_snapshots

Stores the publication record for the cohort. Its child rows contain the fixed results.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `cohort_id` | `smallint` | No | — | Primary key and foreign key to `cohort.id`. Allows one snapshot per cohort. |
| `published_at` | `timestamptz` | No | Current time | Publication time. |
| `published_by` | `uuid` | No | — | Foreign key to `accounts.id`. The publisher must be an admin when the operation commits. |

## Table: published_results

Stores one placement and the applicable within-stream ranks for each student included in the snapshot.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `cohort_id` | `smallint` | No | — | Foreign key to `published_snapshots.cohort_id`. |
| `student_index` | `text` | No | — | Foreign key to `accounts.student_index`. Used internally to link results to their owner. |
| `preferred_stream` | `stream` | Yes | null | Choice at closure, if submitted. |
| `assigned_stream` | `stream` | Yes | null | Assigned stream. Null for Pending placements. |
| `pending_reason` | `pending_reason` | Yes | null | Required for a Pending placement. |
| `selection_gpa_numerator` | `bigint` | Yes | null | Exact selection score for the preferred specialist stream, when available. |
| `selection_gpa_denominator` | `bigint` | Yes | null | Paired with the numerator. |
| `stream_selection_rank` | `smallint` | Yes | null | Rank by selection GPA among students assigned to the same specialist stream, when calculable. |
| `stream_cgpa_rank` | `smallint` | Yes | null | Rank by Semester 3 CGPA among students assigned to the same stream, when calculable. |

Primary key (`cohort_id`, `student_index`) serves lookup of the student's published placement. Exactly one of `assigned_stream` and `pending_reason` is set. A specialist assignment must match the preferred stream. A Pending placement requires a specialist preference. A cutoff tie requires a selection GPA, while an unavailable selection GPA requires both score fields to be null. GPA fractions follow the conventions above and each stored rank must be positive. `stream_selection_rank` requires a specialist assignment and a selection GPA. Before committing publication, verify that every `stream_cgpa_rank` has a corresponding assignment and calculable `cgpa_3` in `published_cohort_ranks`.

## Table: published_cohort_ranks

Stores the final scores and ranks for the full cohort. Stream lists read Semester 3 CGPA here and the corresponding stream rank from `published_results`.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `cohort_id` | `smallint` | No | — | Part of the foreign key to `published_results`. |
| `student_index` | `text` | No | — | Part of the foreign key to `published_results`. |
| `metric` | `cohort_rank_metric` | No | — | One row per GPA metric and student in the snapshot. |
| `gpa_numerator` | `bigint` | Yes | null | Exact GPA numerator or null if unavailable. |
| `gpa_denominator` | `bigint` | Yes | null | Paired with the numerator. |
| `cohort_rank` | `smallint` | Yes | null | Positive competition rank when the GPA is calculable. |

Primary key (`cohort_id`, `student_index`, `metric`) serves published result lookup. A composite foreign key (`cohort_id`, `student_index`) requires a corresponding placement row. GPA numerator, denominator, and rank must be all present or all null. Each snapshot includes all four metrics for every included student.

## Table: credential_rate_limits

Stores short-lived sign-in and registration throttle counters shared across application instances.

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| `bucket_key` | `text` | No | — | Primary key. Application-derived keyed digest for the operation scope and throttle identifier. |
| `attempt_count` | `integer` | No | — | Positive count for the current window. Increment atomically. |
| `expires_at` | `timestamptz` | No | — | End of the rate-limit window. An expired bucket can be reset or removed. |

The primary key supports atomic admission per bucket. Keep a fixed expiry for the current window, reset expired buckets on the next attempt, and reject further attempts in an exhausted window. Index `expires_at` to support bounded cleanup of expired counters.

## Logic in the database

| Operation | Database mechanism | Enforces |
|---|---|---|
| Register student | Transaction, roster foreign key, and unique student index. Lock the cohort row and check Open status before writes. | BR-01, BR-04 |
| Update grades | Hold the cohort row lock and confirm Open. Compare the form revision against the student's `accounts.grade_revision`. On a match, write all accepted entries and increment the revision once in the same transaction. Reject a mismatch before altering any entries. | BR-03, BR-04 |
| Update preference | Hold the cohort row lock and confirm Open before storing the latest accepted choice. | BR-04, BR-05 |
| Close submissions | Lock the cohort row, verify Open and the expected `status_revision`, and recheck the reviewed readiness totals. Set Closed and `closed_at` and increment `status_revision` together. | BR-04, BR-09 |
| Reopen submissions | Lock the cohort row and verify Closed and the expected `status_revision`. Set Open, clear `closed_at`, and increment `status_revision` together. Preserve accepted submissions. | BR-04, BR-09, BR-10 |
| Publish results | Lock the cohort row and verify Closed and the preview's `status_revision`. Insert the snapshot and all result rows, set Published, and increment `status_revision` in the same transaction. The snapshot key prevents duplicate publication. | BR-10 |
| Protect published data | Give the application database role read and insert access to snapshot tables. Restrict updates and deletes to the separate migration owner. | BR-10 |

The server enforces actor permissions, completeness of the 21 module entries, score logic, and all rank-list projections. The runtime role accesses the database from the Next.js server. When displaying published results, read identities from `accounts` and apply the current visibility settings. Use primary and unique indexes for application lookups and sort the small cohort's rank lists from the stored values.

## Migration order and seed data

1. Create enum types, `cohort`, `roster_entries`, `accounts`, `modules`, and `module_offerings`.
2. Create `student_grades`, `stream_preferences`, `published_snapshots`, `published_results`, `published_cohort_ranks`, and `credential_rate_limits`. Apply constraints, indexes, and runtime grants.
3. Seed cohort state as Setup, then seed the 21 modules and 21 offerings from the approved curriculum. Validate the semester credit totals against `02_domain-and-rules.md`. Migrate existing Setup or Open cohorts from the previous credit split without changing grades. Require reopening before migrating an old Closed cohort. Retain the original offerings for an already Published cohort.
4. In production, import eligible indices through the private roster command and provision the initial admin through the separate operator command. Transition the prepared cohort to Open.
5. In local and preview environments, use a synthetic roster, open the test cohort, and seed at least one student and one admin with environment-specific test credentials.
