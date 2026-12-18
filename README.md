# CSE 24 Stream Placement Estimator

An unofficial Semester 4 stream-placement estimator for University of Moratuwa CSE 24 students. See the [approved task tracker](docs/07_task-tracker.md) for the implementation status.

## Local development

Use Node.js 24 and PostgreSQL. Copy `.env.example` to `.env.local` and fill in the local settings. Put an owner connection in `OPERATOR_DATABASE_URL` for the commands below. Put a separate login in `DATABASE_URL` and grant that login membership of `estimator_runtime` after migrating. The synthetic seed uses the passwords supplied in the local environment.

```sh
npm ci
npm run db:migrate
npm run db:seed:synthetic
npm run dev
```

Open the sign-in page and use `249901A` for the synthetic student or `SYNTHETIC-ADMIN` for the synthetic admin. Seed retries preserve existing accounts and their passwords. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` for the release checks.

The Phase 0 browser check uses two local instances of the same production build at ports 3341 and 3342, a synthetic database, and Chrome. Set `AUTH_TRUST_HOST=true` in both local server processes when using `npm start`. Run `npm run test:phase-0:browser` after both servers start. Set `PHASE0_BROWSER=msedge` to use an installed Microsoft Edge instead. Screenshots are saved under `output/phase-0/`.

The Phase 1 browser check uses two local production-build instances on ports 3351 and 3352 and a fresh synthetic database. Point both instances at that database and set the test shell’s `OPERATOR_DATABASE_URL` to its owner connection. Run `npm run test:phase-1:browser`. The check claims synthetic index `249902B`, exercises the shared throttle, edits its grades and saves screenshots in `output/phase-1/`. Use a fresh synthetic database for each run.

The Phase 2 browser check uses a local production build on port 3361 with a fresh database seeded using `npm run db:seed:synthetic`. Set the test shell’s `OPERATOR_DATABASE_URL` to the same database’s owner connection. Run `npm run test:phase-2:browser` to create the ranking fixtures, verify the student and admin flows, and save screenshots in `output/phase-2/`.

The Phase 3 browser check uses a local production build on port 3371 and a fresh database seeded using `npm run db:seed:synthetic`. Point the test shell’s `OPERATOR_DATABASE_URL` at that database’s owner connection. Run `npm run test:phase-3:browser` to create the publication fixtures, exercise closure and publication, and save screenshots in `output/phase-3/`. The check leaves that synthetic cohort Published.

## Synthetic Vercel preview

1. Provision an empty Neon database dedicated to the preview. Set its owner connection and the two synthetic passwords in the operator environment. Run `npm run db:migrate` and `npm run db:seed:synthetic` against that database.
2. Give a dedicated runtime login membership of `estimator_runtime`. Set its pooled connection as `DATABASE_URL` and a preview-specific `AUTH_SECRET` in the Vercel **Preview** environment. Keep the database owner connection and the synthetic passwords in the operator environment.
3. Select Next.js and Node.js 24 for the Vercel project. Deploy to Preview by pushing a preview branch from a connected Git repository or by running `vercel deploy` from the linked checkout. Verify sign-in and sign-out for both synthetic roles on the deployment URL.

See [Vercel environments](https://vercel.com/docs/deployments/environments), [Vercel CLI deploy](https://vercel.com/docs/cli/deploy), and [Neon connection pooling](https://neon.com/docs/connect/connection-pooling).

## Operator commands

- `npm run db:seed` installs the curriculum and the initial Setup row. The production roster and admin are provisioned separately.
- `npm run db:import-roster -- <approved-index-file>` takes a private text file with one approved index per line and checks for 200 distinct entries. Keep the file and the roster workbook outside the checkout.
- `npm run db:bootstrap-admin` reads `INITIAL_ADMIN_LOGIN`, `INITIAL_ADMIN_NAME`, and `INITIAL_ADMIN_PASSWORD` from the operator environment. It creates one standalone admin per database. A retry with the same login preserves the existing account.

## Local 200-student release check

Start two instances of the same production build on ports 3351 and 3352 using a fresh local PostgreSQL database with the migrations and synthetic seed applied. Run `npm run test:phase-1:browser` first to claim the second synthetic index. In the same test shell, set `PHASE4_RELEASE=1` and `PHASE3_URL=http://127.0.0.1:3351`, then run `npm run test:phase-3:browser`. The release check adds generated classmates, checks all four GPA criteria before and after publication, and leaves the synthetic cohort Published. Screenshots are saved under `output/phase-4/`.

## Manual production launch

1. Complete the hosted release check on the Vercel Preview deployment with a 200-student synthetic dataset and record the preview URL and release revision. Verify both roles, registration, rank visibility, and the full publication lifecycle there.
2. Provision separate production Neon and Vercel environment values. Use a dedicated production runtime login with membership in `estimator_runtime`, a pooled `DATABASE_URL`, and a production-specific `AUTH_SECRET`. Set Next.js and Node.js 24 in Vercel. Keep the direct `OPERATOR_DATABASE_URL` and initial-admin credentials in the private operator environment.
3. Run `npm run db:migrate`, `npm run db:seed`, `npm run db:import-roster -- <approved-index-file>`, and `npm run db:bootstrap-admin` against production. Confirm 200 approved indices, one standalone admin, and cohort status `Setup`. Keep the approved index file and roster workbook outside the checkout.
4. Deploy the reviewed revision to Production. Verify the deployment revision and logs, initial-admin sign-in, and that `/register` displays the Setup state.
5. When ready to open registration, run the following with the production operator connection. Confirm it returns one row with status `Open` and the incremented revision.

```sql
UPDATE cohort
SET status = 'Open', status_revision = status_revision + 1
WHERE id = 1 AND status = 'Setup'
  AND (SELECT count(*) FROM roster_entries) = 200
  AND (SELECT count(*) FROM accounts WHERE student_index IS NULL AND is_admin) = 1
RETURNING status, status_revision;
```

6. Verify that `/register` now shows the registration form, confirm the admin can still sign in, and review Vercel error logs.

