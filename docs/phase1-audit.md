# Phase 1 calculator audit — 30 November 2026

Scope: the 34 discoverable calculators, including the remaining 28 requested in this batch. Currency Converter remains excluded from public discovery. Work stays in draft PR #40; no merge, automatic merge or Hostinger publication is authorised by this audit.

## Changes in the remaining 28

- Calendar age now uses completed anniversaries and clamped months; date shifts clamp month ends. Calculations use date-only UTC arithmetic and expose UK dates where relevant. Gregorian conventions and leap-birthday assumptions are documented.
- Time duration distinguishes wall-clock differences from the device timezone's elapsed time, including DST. The browser suite explicitly tests the UK spring transition.
- Fractions use exact integer arithmetic and reject zero denominators/divisors. Scientific expressions correctly handle signed exponents, precedence, real domains and right-associative powers.
- Statistics reject invalid observations, require at least two values in sample mode and distinguish sample/population variance. Frequency bins count all observations.
- Adult BMI adds UK stone/pounds inputs and exact unit factors. Adult energy estimates identify resting energy versus activity-adjusted expenditure, without prescribing a weight-loss intake. Circumference body-fat results reject unusable measurements and avoid clinical classifications. Devine reference weight is not presented as a personal target or an invented healthy range.
- Ovulation dates are labelled as calendar assumptions, not contraception or measured fertility. Pregnancy dating reports completed weeks/days and a conventional LMP + 280-day estimate.
- GPA is labelled as a US-style four-point calculation, including its displayed plus/minus mapping. Grade component weights must total 100%.
- Manual salary deductions are explicitly distinct from UK PAYE. US sales tax is explicitly distinct from UK VAT. UK Income Tax retains jurisdiction-specific 2026/27 bands and employee NI calculations.
- UK-facing borrowing/projection forms default to GBP. Existing mortgage, loan, investment, retirement and amortisation schedules and charts remain available. Compound interest now has a checkpoint chart using the same projection engine as its result.
- Unit conversion resets incompatible unit selections on category changes; unsupported options and temperatures below absolute zero are rejected. Distance and mass conversions preserve exact statutory factors before display rounding.
- All 28 pages add a structured guide: relevant background, methodology, terminology with examples, worked example, visual interpretation, limitations and source links. Metadata and generic FAQ structured data follow the audited behaviour. Existing specialised financial articles remain available.
- Submitted results drive the new charts. Shared forms catch calculation exceptions and show an accessible error rather than crashing. Decimal inputs without a configured step accept decimals; explicitly configured steps retain their constraints.

## Visual decisions

| Calculators | Visual treatment |
| --- | --- |
| Compound interest | Balance checkpoints with currency labels; result separately identifies contributions and interest |
| BMR, TDEE, calorie | Activity scenarios on the same kcal/day scale |
| Standard deviation | Observation frequency bins; no mixed mean/variance scales |
| GPA | Labelled 0–4 meter, without UK classification claims |
| Grade | Weighted percentage-point bars for feasible targets |
| Fraction | One-whole share bar for values in [0,1]; exact fraction text for other results |
| Manual salary deduction, US sales tax | Parts of the same currency total |
| Mortgage, loan, amortisation, investment, retirement, income tax | Existing charts and numerical schedules/breakdowns retained |
| Age, date, duration, ovulation, pregnancy | Date/time results and explicit assumptions; no invented probability or calendar-unit bar charts |
| BMI, body fat, Devine reference | Clearly qualified numerical result; no individual clinical risk gauge |
| Unit, miles/kilometres, pounds/kilograms | Equivalence and conversion factors; no bars comparing unlike units |
| Scientific | Scalar result; plotting requires a defined variable and domain, which this tool does not request |

## Validation

The committed CI workflow installs locked dependencies, builds production, typechecks, lints and runs the arithmetic suites. Its browser suite checks all 34 calculators at 1440 × 1000 and 390 × 844, captures screenshots, checks page overflow and glossary access, and tests expected results plus important invalid/boundary inputs. Browser traffic to external origins is blocked to avoid sending analytics events.

Local npm network access is restricted. GitHub CI is the authority for the required build/type/lint/full-test results. A local Node 24 TypeScript-stripping check verified the new arithmetic helpers and generic fixtures; it is not a substitute for the compiled npm test runner.

Verified run: https://github.com/azharuljalil-design/nexora-calculator/actions/runs/46437969244 passed production build, typecheck, lint, 86 tests and 68 browser scenarios. Captured mobile screenshots for all calculators and representative chart/article layouts were inspected. The final PR head is validated again after small presentation-label changes.

## Existing publication blocker

The dependency installation reported 17 advisories (2 moderate, 14 high and 1 critical), including a warning on the existing Next.js 14.2.5 dependency. No dependency versions or deployment settings are changed in this calculator batch. These findings need a dependency/security update and verification before publication; a passing functional suite does not clear them.

Medical outputs are informational adult/calendar estimates with the stated scope. Financial projections omit the stated real-world factors. No model promises clinical accuracy, investment returns, lender approval or exact payroll results.
