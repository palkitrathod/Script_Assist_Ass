# AI usage

## Tools and what they were used for

Claude Code (Claude Sonnet 5.6), as an agent with a terminal. It probed the three apps with
throwaway scripts, wrote the framework, tests, CI workflow and these documents, and ran the lint,
test and reliability commands. I set the task and own the submission.

## Where the AI output was wrong or weak, and how it was caught

The first Restful-Booker fixture fetched one auth token per worker and reused it for every test.
It looked sensible and passed a normal run. The `--repeat-each=5 --workers=4` run then failed four
API tests, including a `403` on DELETE with what should have been a valid token. The hosted service
resets itself every 10 minutes (stated on its home page), which the design had not allowed for.
The fix and evidence are in [RELIABILITY](RELIABILITY.md).

A second, smaller one: an exploration script read the page as soon as the URL changed. Sauce Demo
changes the URL before it renders, so the script reported no product images for one user. The
mismatch with the other user's six images gave it away, and it was re-run waiting for elements.

## Where it saved real time, and how the result was verified

Characterising `problem_user`: scripted probing of sorting, cart buttons, images, product links and
the checkout form found six defects quickly. Because `test.fail()` also "passes" when a test fails
for the wrong reason, each result was verified by temporarily removing `test.fail()` and reading
the actual failure: 1 unique image instead of 6, a cart count of 3 instead of 6, the first name
showing "Lovelace", and so on. API cleanup was verified the same way: a deliberately failing test
created a booking, and a follow-up request for it returned 404.
