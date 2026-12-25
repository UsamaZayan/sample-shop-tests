# Sample Shop tests

Automated tests for a small online shop in Arabic and English, with the kind of report a client gets at the end.

**[Read the full report](https://usamazayan.github.io/sample-shop-tests/report/)**

[![The first page of the test report](report/preview.png)](https://usamazayan.github.io/sample-shop-tests/report/)

The shop is a practice site made for this project. Version 1.0 has six bugs planted on purpose, and version 1.1 fixes them. The tests find all six bugs in version 1.0 and pass on version 1.1.

## What the tests cover

Ten customer journeys, from opening a product to placing an order. Each one runs in English and Arabic, on a desktop screen and a phone-sized screen, which makes 40 checks.

Half of the planted bugs appear only in Arabic, such as a Help button that covers Checkout because it doesn't move when the page turns around.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npx playwright install chromium
npm test
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests version 1.1. All 40 checks pass. |
| `npm run test:bugs` | Tests version 1.0. The 17 checks that touch a planted bug fail. |
| `npm run report` | Tests both versions, then writes `report/index.html`. |
| `npm run shop` | Opens the shop at http://localhost:4810/en/. Use `npm run shop -- 1.0` for the version with bugs. |

After a run, `npx playwright show-report results/1.1/html` opens the detailed results. For version 1.0, use `results/1.0/html`: each failure there has a screenshot and a step-by-step recording.

## How it's put together

| Folder | What's in it |
| --- | --- |
| `tests/` | The ten journeys, written with [Playwright](https://playwright.dev) in TypeScript |
| `shop/` | The sample shop, with its bugs listed in `planted-bugs.mjs` |
| `scripts/` | The bug write-ups and the code that builds the report |
| `report/` | The finished report |

- **Tests read the page the way a customer does.** They look for a button by its words, in the language being tested. The expected words are in `tests/words.ts`, kept apart from the shop's own text, so a wrong translation fails a test.
- **Every test starts with its own empty cart.** They can run at the same time without affecting each other.
- **The report can't drift from the results.** It isn't written if a failed check has no bug write-up, or if a write-up has no failed check.
- **GitHub runs everything on each change** and keeps the results for download.

## What it doesn't cover

Safari and iPhones, real devices, card payments, heavy traffic and security. The phone is emulated in Chromium.

Built with the help of [Claude Code](https://claude.com/claude-code).
