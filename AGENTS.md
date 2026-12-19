# CSE 24 Stream Placement Estimator

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: the approved project specs  
> Read this when: Starting or completing a task in this repository

An unofficial Semester 4 stream-placement estimator for University of Moratuwa CSE 24 students.

## Reading the specs

Search for the relevant route, table, or rule ID and read that section. Keep `docs/00_overview.md` out of the implementation context. It is the human-facing summary.

| Task | Read |
|---|---|
| Build or change a page | The route in [API and pages](docs/05_api-and-pages.md), its [copy](docs/06_content-copy.md), [DESIGN.md](DESIGN.md), and relevant domain rules. |
| Build or change a server operation | The operation in [API and pages](docs/05_api-and-pages.md), its BR-IDs in [domain rules](docs/02_domain-and-rules.md), and its tables in [database schema](docs/04_database-schema.md). |
| Change data or concurrent writes | The [database schema](docs/04_database-schema.md) and relevant [domain rules](docs/02_domain-and-rules.md). |
| Change the stack, dependencies, auth configuration, or deployment | [Architecture](docs/03_architecture.md). |
| Change requirements or product behaviour | [Requirements](docs/01_requirements.md) and [domain rules](docs/02_domain-and-rules.md). |
| Pick up or complete an implementation task | [Task tracker](docs/07_task-tracker.md). |

Resolve conflicts using the owning spec. Requirements owns scope, domain rules owns behaviour and status, architecture owns technology, database schema owns storage, API and pages owns interfaces, content copy owns visible wording, and DESIGN.md owns appearance. Report any conflict, update the dependent spec to match the owner, and ask the project owner when the source decision is unclear.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS, and a Vercel Node.js runtime.
- Neon PostgreSQL accessed from the server through `pg`.
- Auth.js Credentials for index-and-password sign-in. The app persists accounts and verifies passwords.

## Commands planned for the scaffold

The project is at the specification stage. T-01 and T-02 establish the application and scripts. Use the actual package scripts once they exist.

| Purpose | Planned command |
|---|---|
| Run locally | `npm run dev` |
| Lint and type-check | `npm run lint`, `npm run typecheck` |
| Run automated tests | `npm test` |
| Build for production | `npm run build` |
| Apply database migrations | `npm run db:migrate` |
| Seed a synthetic development database | `npm run db:seed` |

## Data and access guarantees

- **BR-01, BR-03.** Claim only an approved roster index. Create the account and all required module entries together. Accept a grade, Medical absence, or explicit Awaiting result for each standard module, and apply the approved semester credit assignments.
- **BR-02, BR-08, BR-09.** Enforce ownership, student access, and admin roles on the server. Build cohort and stream rank-list responses from the permitted fields before sending them to the browser.
- **BR-04, BR-10.** Check cohort status inside the protected write transaction. Only admins may reopen a Closed cohort before publication. Serialize reopening and publication against the current closure. Publication commits all final results together and Published is terminal.
- **BR-06, BR-07.** Keep exact GPA comparisons for ties and allocation. Use provisional GPAs only on the private dashboard. Apply the approved Pending and Main fallback rules.
- Keep the roster workbook private. Import approved index numbers through the operator command and use synthetic records in previews and tests.

## Changing a decision

Update the owning spec first. Record its review status and mark affected specs `Needs update` when they still need revision. Tell the project owner which decisions and overview diagrams were affected.

## Finishing a task

Update the task in the tracker and report what changed, how it was verified, and what remains. Task progress leaves the tracker approval status in place. At the end of a phase, present its gate results to the project owner for review.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
