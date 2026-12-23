# Script Assist QA assignment

Playwright + TypeScript (strict) framework covering Sauce Demo (UI), TodoMVC (UI) and
Restful-Booker (API).

CI: [workflow runs](https://github.com/palkitrathod/Script_Assist_Ass/actions/workflows/tests.yml). Successful runs: [full suite, 34 passed](https://github.com/palkitrathod/Script_Assist_Ass/actions/runs/51276253861) and [smoke on push, 8 passed](https://github.com/palkitrathod/Script_Assist_Ass/actions/runs/51258943910).

## Setup (under 5 minutes)

Needs Node 20.19+ or 22.13+ (required by Playwright 1.66 and Faker 10; Node 18 is end-of-life). CI and local runs use Node 22.

```bash
npm ci
```

```bash
npx playwright install chromium
```

```bash
cp .env.example .env
```

```bash
npm test
```

`.env` is git-ignored. `.env.example` holds only the demo values that these public apps print
themselves. Environment variables override `.env`.

## Running

| What          | Command                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Everything    | `npm test`                                                                                                                        |
| By tag        | `npm run test:smoke`, `npm run test:regression`, or `npx playwright test --grep @smoke`                                           |
| By role       | `npx playwright test --grep @problem_user` (also `@standard_user`, `@locked_out_user`, `@performance_glitch_user`)                |
| By app        | `APP=todomvc npx playwright test` (`saucedemo`, `todomvc`, `restful-booker`)                                                      |
| By project    | `npx playwright test --project=restful-booker-api` (also `saucedemo-ui`, `todomvc-ui`), or `npm run test:api` / `npm run test:ui` |
| Quality gates | `npm run check` (types, ESLint, Prettier)                                                                                         |
| Last report   | `npm run report`                                                                                                                  |

## Layout

```
config/      app registry (apps.ts) and environment loading
pages/       page objects, one folder per app
api/         Restful-Booker client and Zod schemas
fixtures/    typed fixtures, one file per app
test-data/   Faker builders (customers, bookings, todos) and the product catalog
utils/       small pure helpers
tests/       specs per app, plus triage/
docs/        TRIAGE, RELIABILITY, AI_USAGE
```

## Reading the code

Follow one test from top to bottom:

1. `tests/saucedemo/checkout.spec.ts`: what is being tested, written with page object methods.
2. `fixtures/saucedemo.ts`: where `inventoryPage`, `cartPage` and the logged-in session come from.
3. `pages/saucedemo/`: the locators and actions for each screen.
4. `config/apps.ts` and `playwright.config.ts`: how each app becomes a Playwright project.

For the API, start at `tests/restful-booker/lifecycle.spec.ts`, then `fixtures/booker.ts`,
`fixtures/TestBookings.ts` (test data and cleanup) and `api/BookingClient.ts`.

## Main design decisions

- **One registry drives everything.** `config/apps.ts` holds each app's kind, base URL variable,
  roles, tags, test-id attribute and specs. `playwright.config.ts` turns it into projects, so there
  is no per-app config to copy.
- **Test-id attribute is per app** (`data-test` on Sauce Demo, `data-testid` on TodoMVC). Locators
  prefer role and label, then test-id.
- **Role login once per worker.** `test.use({ role })` supplies an in-memory `storageState`. The
  app's session cookie lasts 10 minutes, so the fixture logs in again after 8. Nothing is written
  to disk.
- **Generated inputs, fixed expectations.** Customers, bookings, todo titles and invalid
  credentials come from Faker. The product catalog, user names and app messages stay fixed because
  they are what the tests assert against. Each test records a `faker-seed` annotation in the report;
  replay a failure with `FAKER_SEED=<seed> npx playwright test <file>`.
- **Test data owns its cleanup.** The `bookings` fixture deletes what it created in teardown,
  whether or not the test passed. No test relies on existing data.
- **Slow user:** longer timeouts on the two assertions that need them, plus `test.slow()` for that
  one test. Global timeouts are unchanged.
- **Retries:** 2 in CI, 0 locally for UI so flakiness stays visible. The API project gets 1 local
  retry because the hosted service resets itself (see [RELIABILITY](docs/RELIABILITY.md)).
- **Trace and screenshot** are kept on failure.

## Test inventory

| Area                     | Tests | Notes                                                          |
| ------------------------ | ----: | -------------------------------------------------------------- |
| Sauce Demo functional    |     9 | login 3, protected URL 1, inventory 2, checkout 2, slow user 1 |
| Sauce Demo known defects |     6 | one `test.fail()` record per `problem_user` bug                |
| Triage (corrected spec)  |     2 |                                                                |
| TodoMVC                  |     4 |                                                                |
| Restful-Booker           |    13 | lifecycle 5, negative 8                                        |

The 8-10 limit in the brief is applied to the functional Sauce Demo tests (9). The defect records
are kept separate, one per bug, so that fixing one bug is reported on its own.

## Defects found

`problem_user` (see `tests/saucedemo/problem-user.spec.ts`): all products show the same broken
image; sorting does nothing; only some items can be added; "Remove" does nothing; product links
open another item; typing the last name overwrites the first name, which blocks checkout.

Restful-Booker: wrong field types are accepted and stored as `null` or a broken date; missing
required fields return 500 instead of 400; a wrong password returns 200; update or delete of an
unknown ID returns 405 instead of 404.

## Onboarding a third app

1. Add an entry to `config/apps.ts` (and its name to `AppName`).
2. Add its base URL (and any credentials) to `.env.example`, your `.env`, and CI secrets if private.
3. Add page objects under `pages/<app>/` (or an API client under `api/`).
4. Add `fixtures/<app>.ts` exporting `test` and `expect`.
5. Add specs under `tests/<app>/`, tag the describe with `apps['<app>'].tags`, and mark a few `@smoke`.
6. Run `APP=<app> npx playwright test`.

No change to `playwright.config.ts` or the workflow is needed.

## CI

`.github/workflows/tests.yml`: smoke on pull requests and pushes to `main`; the full suite nightly
(02:00 UTC) and on manual dispatch. npm and browser downloads are cached. The HTML report is always
uploaded; traces and screenshots are uploaded on failure. Sharding is not used (the suite takes
well under a minute locally).

## Left out, and what I would do with more time

- Chromium only; no Firefox, WebKit or mobile projects.
- No checks for `error_user` or `visual_user`, and no visual or accessibility testing.
- Sharding and a merged blob report once the suite is large enough to need them.
- A local Restful-Booker in CI (container) to remove the shared-service reset as a variable.
- `test.fail()` accepts any failure; for defect records I would add a check of the failure message
  with a small custom reporter.
