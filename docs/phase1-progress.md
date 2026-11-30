# NexoraCalculator 2.0: Phase 1

Publication is deferred until Phase 1 is finished. Keep all work in the review branch and do not merge into main or deploy to Hostinger.

Implemented means the upgrade source is present; consult PR #40 and its latest checks for validation results. The currency converter remains excluded from public discovery and is outside this 34-calculator inventory.

For each calculator: review UK defaults and units, mathematical behaviour and validation; supply a useful chart or explain why it would not help; provide terminology, worked examples, relevant background/history, methodology, limitations, references and natural search wording; verify desktop/mobile rendering and preserve canonical routes, FAQs and related links.

| Calculator | Slug | Upgrade status |
| --- | --- | --- |
| Age Calculator | age-calculator | Implemented in PR #40 |
| Amortization Calculator | amortization-calculator | Implemented in PR #40 |
| BMI Calculator | bmi-calculator | Implemented in PR #40 |
| BMR Calculator | bmr-calculator | Implemented in PR #40 |
| Body Fat Calculator | body-fat-calculator | Implemented in PR #40 |
| Calorie Calculator | calorie-calculator | Implemented in PR #40 |
| Compound Interest Calculator | compound-interest-calculator | Implemented in PR #40 |
| Date Calculator | date-calculator | Implemented in PR #40 |
| Fraction Calculator | fraction-calculator | Implemented in PR #40 |
| GPA Calculator | gpa-calculator | Implemented in PR #40 |
| Grade Calculator | grade-calculator | Implemented in PR #40 |
| Ideal Weight Calculator | ideal-weight-calculator | Implemented in PR #40 |
| Investment Calculator | investment-calculator | Implemented in PR #40 |
| Loan Calculator | loan-calculator | Implemented in PR #40 |
| Miles and Kilometres Converter | miles-kilometers-converter | Implemented in PR #40 |
| Ovulation Calculator | ovulation-calculator | Implemented in PR #40 |
| Percentage Calculator | percentage-calculator | Implemented in PR #40 |
| Pounds and Kilograms Converter | pounds-kilograms-converter | Implemented in PR #40 |
| Pregnancy Calculator | pregnancy-calculator | Implemented in PR #40 |
| Retirement Calculator | retirement-calculator | Implemented in PR #40 |
| Manual Salary Deduction Calculator | salary-calculator | Implemented in PR #40 |
| US Sales Tax Calculator | sales-tax-calculator | Implemented in PR #40 |
| Scientific Calculator | scientific-calculator | Implemented in PR #40 |
| Standard Deviation Calculator | standard-deviation-calculator | Implemented in PR #40 |
| TDEE Calculator | tdee-calculator | Implemented in PR #40 |
| Time Duration Calculator | time-duration-calculator | Implemented in PR #40 |
| Tip Calculator | tip-calculator | Implemented in PR #40 |
| UK Hourly to Salary Calculator | hourly-to-salary-calculator | Implemented in PR #40 |
| UK Income Tax Calculator | income-tax-calculator | Implemented in PR #40 |
| UK Mortgage Calculator | mortgage-calculator | Implemented in PR #40 |
| UK Salary to Hourly Calculator | salary-to-hourly-calculator | Implemented in PR #40 |
| UK Savings Calculator | savings-calculator | Implemented in PR #40 |
| UK VAT Calculator | vat-calculator | Implemented in PR #40 |
| Unit Converter | unit-converter | Implemented in PR #40 |

All 34 calculator upgrades are implemented, including the remaining 28. CI run 46437969244 passed production build, typecheck, lint, 86 arithmetic/regression tests and all 68 desktop/mobile browser scenarios. Source changes after that run are rechecked by the latest PR check. See phase1-audit.md for the audit scope, chart decisions and existing dependency-security publication blocker. No merge or deployment has taken place.
