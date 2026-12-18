# Architecture

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: 01_requirements.md, 02_domain-and-rules.md  
> Read this when: Creating application modules, adding dependencies, or changing authentication, data access, or deployment

## Stack

| Layer | Choice | Version policy | Notes |
|---|---|---|---|
| Web framework | Next.js App Router | Supported stable release | One application serves pages and server operations. |
| Language | TypeScript | Version supported by the chosen Next.js release | Share types between server operations and the UI. |
| Styling | Tailwind CSS | Stable v4 release | Use the supported Next.js integration. [Tailwind CSS setup](https://tailwindcss.com/docs/installation/framework-guides/nextjs) |
| Server runtime | Node.js on Vercel | Vercel-supported LTS | Keep the local and deployment versions aligned. [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) |
| Persistence | Neon PostgreSQL with `pg` | Provider-supported PostgreSQL and a compatible stable driver | Use a pooled PostgreSQL connection with support for interactive transactions. [Neon connection pooling](https://neon.com/docs/connect/connection-pooling) |
| Authentication | Auth.js Credentials (`next-auth`) | Pin a release compatible with the chosen Next.js version | The app owns registration and verifies credentials against PostgreSQL. Auth.js manages sign-in and sessions. [Auth.js Credentials](https://authjs.dev/getting-started/authentication/credentials) |
| Hosting | Vercel | Managed | Deploy the Next.js application and its server operations together. |

Pin the selected dependency versions through the project lockfile and pin the Node.js major version in project configuration.

## Folder structure

```text
src/app/        Page routes, layouts, and server entry points
src/components/ Shared UI and interactive controls
src/domain/     GPA, ranking, and placement rules
src/server/     Authentication, authorization, and use-case orchestration
src/db/         Server-only queries and transaction boundaries
scripts/        Private operator commands for the roster and initial admin
```

## Module boundaries

| Module | Responsibility | Boundary |
|---|---|---|
| Pages and UI | Render authorized results and collect input. | Use Client Components for interactions that need browser state, such as switching a published rank criterion. |
| Server operations | Check the session, role, ownership, and request input before calling a use case. | Enforce permissions at each server entry point and near data access. [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication) |
| Domain | Calculate GPA, ranks, and placements from supplied grades, credits, and preferences. | Pure calculations shared by live reads and publication. Use exact fractions or equivalent exact comparisons for GPA ties. Use one shared display formatter that rounds exact values by the domain midpoint rule. |
| Data access | Read and write PostgreSQL records using parameterized queries and transactions. | Keep database credentials and private records on the server. Only return fields permitted by the viewer's role and visibility settings. |

## Authentication and sessions

- Student registration and sign-in follow F-01, BR-01, and BR-02. Use the normalized roster index as the student sign-in identifier. The application stores the account and its initial grades together in PostgreSQL. The browser submits the password over HTTPS.
- Store salted Argon2id password hashes. Validate the domain's password length before hashing or verifying a password. The Credentials provider calls server-side verification against the stored hash. Keep sign-in and registration rate-limit state in PostgreSQL, with separate scopes shared across application instances. Return a generic response for invalid credentials. [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- Apply the registration throttle before looking up a roster entry or hashing a password. Start with a configurable limit of 240 attempts per five-minute window per trusted source address, including invalid submissions. This permits a first attempt from all 200 students behind a shared connection and allows some retries. On Vercel, use the platform-provided client address. Store only keyed bucket digests and expiring counters. An expired window allows new attempts. Return a retryable error if the throttle store is unavailable. [Vercel request headers](https://vercel.com/docs/headers/request-headers#x-forwarded-for)
- Use Auth.js encrypted JWT sessions in secure, HTTP-only cookies. Keep the session identity to the internal account ID and resolve permissions from current server-side account data. [Auth.js Credentials reference](https://authjs.dev/reference/core/providers/credentials) · [Auth.js session strategies](https://authjs.dev/concepts/session-strategies)
- Provision the single initial admin and their login identifier through a trusted operator command. Subsequent promotions follow BR-09, and promoted students keep using their index numbers.

## Data access and concurrency

- Use one checked-out `pg` client throughout each transaction and release it when the transaction ends. [node-postgres transactions](https://node-postgres.com/features/transactions)
- Import only the eligible index column values required by F-01 using a private operator command. Keep the roster workbook outside the deployed assets and use synthetic rosters in previews and tests.
- Validate and throttle registration, and precheck the roster entry before password hashing. Keep hashing outside the cohort lock. Recheck eligibility and the cohort status when committing the account and initial results together. Enforce index uniqueness in PostgreSQL so concurrent registration attempts cannot claim the same index twice.
- Serialize registration, grade and preference writes, closure, reopening, and publication using the cohort row lock. Under that lock, verify state and the admin form's lifecycle revision for transitions. Recheck the readiness counts for closure. The current committed closure defines the input set for its preview and publication.
- To prevent stale grade saves, read the grade entries and their revision consistently. Under the cohort lock, check Open status and compare the revision for the signed-in student's grade set. Commit the grade write and revision increment together.
- Compute live standings from a consistent read of accepted grades and preferences. Refresh the relevant view after a successful change. Serve authenticated rankings dynamically with private, non-shared responses.
- Read the preview from a consistent view of the current closure and use the same calculation for publication. Commit the single published snapshot and state transition together. Serve published ranks and placements from that snapshot. Apply the current identifier visibility settings before returning student-facing rank data.

## Errors and validation

Validate registrations, grade changes, preference changes, and admin mutations on the server. Use the domain rules for accepted values and cross-field validation. Browser checks can give immediate feedback. Return a stable error code and a safe message, with field errors when applicable.

| Category | HTTP status for a route handler | When |
|---|---:|---|
| Invalid input | 400 | A value is missing, malformed, or outside the accepted domain values. |
| Authentication required | 401 | Credentials are invalid or a signed-in session is required. |
| Access denied | 403 | The current account lacks the required role or ownership. |
| State conflict | 409 | The request conflicts with an existing record or the cohort state. |
| Rate limited | 429 | A client reaches the configured attempt limit. |
| Unexpected error | 500 | The operation fails unexpectedly. Log diagnostic context and return a generic message. |

## Environment and deployment

| Setting | Purpose | Scope |
|---|---|---|
| `DATABASE_URL` | PostgreSQL application connection | Server runtime only, configured separately per environment |
| `AUTH_SECRET` | Auth.js secret used to protect session credentials | Server runtime only, configured separately per environment. [Auth.js deployment](https://authjs.dev/getting-started/deployment) |
| `REGISTRATION_RATE_LIMIT` | Optional positive integer cap per source per five-minute window. Defaults to 240 attempts. | Server runtime only, configurable per environment |

Use separate data for local development, Vercel previews, and production. Apply migrations before serving production traffic on the new schema. Verify registration, authenticated rank access, and the admin workflow with synthetic data before loading the production roster. Keep request logs limited to operation, outcome, and correlation ID. Track unexpected errors, publication failures, and plan usage in the hosting dashboard.

## Verification

| Level | Coverage |
|---|---|
| Domain tests | Grade weighting, shared grades across semesters, unavailable GPAs including unreleased shared results, exact ties, seat limits, Main fallback, and rank changes by criterion. |
| PostgreSQL integration tests | Duplicate registration, grade saves with the same revision, write versus closure, changed readiness counts, reopen versus publish, a stale publish after reclosure, competing publish requests, and atomic snapshot creation. |
| Browser checks | Registration, sign-in, student and admin permissions, identifier visibility, publication, and the stream rank switcher. |

## Running cost

| Service | Plan | Cost estimate | Relevant free-tier limits |
|---|---|---:|---|
| Vercel | Hobby, if eligible for personal, non-commercial use | USD 0 per month within allowances | 1 million function invocations, 4 active CPU-hours, and 360 GB-hours of provisioned memory under the plan's allowances. [Vercel Hobby](https://vercel.com/docs/plans/hobby) |
| Neon PostgreSQL | Free | USD 0 per month within allowances | 100 CU-hours per month, 1 GB of storage, and 5 GB of network transfer per project. Hitting the compute or transfer limit suspends compute until the next billing period or an upgrade. [Neon pricing](https://neon.com/pricing) |
| Auth.js | Open-source library in the Next.js app | USD 0 separate service cost | Uses the application's Vercel and Neon allowances. [Auth.js](https://authjs.dev/) |

The starting monthly estimate for the 200-student cohort is USD 0 for hosting, database, and sign-in within those allowances. Check usage during registration and publication, when most students are likely to visit.
