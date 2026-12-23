# Flaky spec triage and code review

## What I observed first

I ran the spec exactly as submitted. Test 1 passed. Test 2 **failed**:

```
TimeoutError: locator.textContent: Timeout 10000ms exceeded.
  - waiting for locator('.inventory_item_price')
```

This is not random. Every test gets a new browser context, so test 2 is **logged out**: `cart.html`
shows the login page and the price never appears. The PR says it passes locally most of the time;
as printed, test 2 cannot pass, so I would ask the author which version they ran locally.
Test 1 is where the timing-dependent (random) risks are.

## Problems, ranked by impact

| #   | Problem                                                                      | Why it is flaky or misleading                                                                                                                                                                                                     |
| --- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Test 2 depends on test 1's login and cart                                    | Tests do not share a context. It fails deterministically, and could never verify "test 1's cart" anyway.                                                                                                                          |
| 2   | Shared `cartCount` variable and `serial` mode                                | Couples the tests. A failure in test 1 skips test 2, a retry re-runs the whole group, and running test 2 alone leaves the variable `undefined`. The final assertion re-checks test 1's number, not anything on the checkout page. |
| 3   | `count()` on the badge, then `expect(...).toBe(1)`                           | `count()` does not wait, so a slow render gives 0. It also counts badge _elements_, not the number shown: with 5 items in the cart it still returns 1.                                                                            |
| 4   | `waitForTimeout(3000)`                                                       | A guess about speed. Too short on a slow CI runner, wasted time everywhere else, and it hides what the test is really waiting for.                                                                                                |
| 5   | `click('#checkout', { force: true })` with nothing asserted after            | `force` skips the checks that the button is visible and enabled, so it can "click" something a user cannot. Nothing verifies that checkout opened.                                                                                |
| 6   | Positional XPath `div[1]//button`                                            | Picks whatever is first. A sort, A/B change or wrapper `div` changes which item is added, or breaks the locator.                                                                                                                  |
| 7   | `$29.99` read once with `textContent()`                                      | No retry on the value. With two items in the cart it throws a strict mode violation. The price is tied to an item the test never names.                                                                                           |
| 8   | Hard-coded URL and credentials                                               | Cannot target another environment, and normalises committing credentials.                                                                                                                                                         |
| 9   | No page objects, fixtures or tags; login done through the UI inside the test | Duplication, slower runs, and the test cannot be selected as smoke or regression.                                                                                                                                                 |

## PR review

> Thanks for the PR. Covering add-to-cart and the price is the right instinct, these are the
> flows that cost money when they break. Most of what follows is about one idea: **each test
> should set up its own world, then wait for what the user would see.** Happy to pair on it.

**blocker** (test 2, `goto('/cart.html')`): This test starts logged out. Playwright gives every
test a fresh context, so nothing from the first test carries over. Try running it alone and open
the trace; you'll see the login page. Please set up the login and cart inside this test (we have a
`role` fixture for login).

**blocker** (`let cartCount` and `mode: 'serial'`): Shared state makes the second test's result
depend on the first. Drop both. If two checks truly belong to one journey, make them one test with
`test.step`.

**blocker** (`.count()` then `toBe(1)`): This reads the page once. Use a web-first assertion, which
retries until it matches: `await expect(header.cartBadge).toHaveText('1')`. It also checks the
number the user sees, not how many badge elements exist.

**blocker** (`waitForTimeout(3000)`): Please remove. Playwright already waits before clicking, and
assertions retry. When something is slow, wait for that specific thing, with a longer timeout on
that one assertion if needed.

**blocker** (`{ force: true }`): What made you add this? If the button wasn't clickable, that is
either a bug worth reporting or a sign we weren't on the page we expected (see the first comment).
Please remove it and assert the next page: `await expect(page).toHaveURL(/checkout-step-one/)`.

**suggestion** (XPath): Name the item you mean. Our `ProductList.add('Sauce Labs Backpack')`
filters the row by product name and clicks its "Add to cart" button by role.

**suggestion** (price check): Use `await expect(priceOf(name)).toHaveText(...)`, with the price
taken from `test-data/products.ts` so it has one home.

**suggestion** (login steps and URL): Use `LoginPage` through the role fixture, and keep the URL and
password in environment variables.

**nit** (test names): "checkout shows correct price" is checked on the cart page. Name it for what
it verifies.

**nit** (tags): Add `@regression` so CI can select it.

## Corrected spec

[`tests/triage/cart.spec.ts`](../tests/triage/cart.spec.ts): two independent tests, role fixture
for login, named products, web-first assertions, and no hard waits, `force` or shared state.
