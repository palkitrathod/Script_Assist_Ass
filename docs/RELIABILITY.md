# Reliability report

Command: `npx playwright test --repeat-each=5 --workers=4` (170 executions per run), run locally
on macOS with Node 22.

## What failed

First run: **166 passed, 4 failed**, all in the API project. The next two runs were clean.

- `403` on DELETE with a token that had been valid
- "Not Found" where a just-created booking should have been
- cleanup assertion failures for the same bookings

## Root cause

Restful-Booker resets itself every 10 minutes (stated on its home page). I polled one booking and
one token every 10 seconds: at the reset the booking changed from 200 to **404** and the token from
200 to **403** at the same moment. The fixture cached one token per worker, so it stayed stale
after a reset, and teardown used that same token.

## What changed

- A new token for every test (was: one per worker).
- Cleanup authenticates again before deleting, and treats "already gone" (405) as success.
- One local retry for the API project only (CI already retries). A reset can still land between two
  requests of one test; no client-side change can prevent that. Playwright reports such a retry as
  `flaky`, so it stays visible.

## After the change

Nine consecutive runs over about 12 minutes: **1530 passed, 0 failed, 0 flaky**. The window is
longer than the reset interval, but I did not confirm that a reset landed during an API test, so
treat the reset handling as reasoned and not proven by these runs.

## Risks designed against in the UI tests

- Session cookie expires after 600s: the role fixture logs in again after 8 minutes.
- The slow user renders in about 5.5s, above the 5s assertion default: longer timeouts on those
  assertions only.
- Sauce Demo changes the URL before rendering: tests wait on elements, not URLs.
- Shared state: each test has its own context and cart; API data uses unique surnames.

After moving test inputs to seeded Faker data, the same command was run once more on the final
code: **170 passed, 0 failed, 0 flaky**.
