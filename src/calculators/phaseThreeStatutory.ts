import { choice, dailyLife, financial, gbp, phaseThreeEntry, unit, amount, whole, type Reference } from "./phaseThreeDefinition";
import { numberInput, type Values } from "./phaseTwoDefinition";

const holiday: Reference = ["GOV.UK: statutory holiday entitlement", "https://www.gov.uk/holiday-entitlement-rights"];
const holidayPay: Reference = ["GOV.UK: holiday pay", "https://www.gov.uk/holiday-entitlement-rights/holiday-pay"];
const loanRates: Reference = ["HMRC: 2026/27 student loan thresholds", "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027#student-loan-and-postgraduate-loan-recovery"];
const lbtt: Reference = ["Revenue Scotland: residential LBTT rates", "https://revenue.scot/taxes/land-buildings-transaction-tax/residential-property"];
const lbttRelief: Reference = ["Revenue Scotland: first-time buyer relief", "https://revenue.scot/taxes/land-buildings-transaction-tax/lbtt-legislation-guidance/lbtt3001-exemptions-reliefs/lbtt3010-tax-reliefs/lbtt3048-first-time-buyer-relief"];
const ads: Reference = ["Revenue Scotland: residential transactions and ADS", "https://revenue.scot/taxes/land-buildings-transaction-tax/lbtt-legislation-guidance/residentialnon-residential-technical-guidance/lbtt4010-residential-transactions"];
const sdlt: Reference = ["HMRC: residential Stamp Duty Land Tax rates", "https://www.gov.uk/stamp-duty-land-tax/residential-property-rates"];
const ltt: Reference = ["Welsh Revenue Authority: LTT rates and bands", "https://www.gov.wales/land-transaction-tax-rates-and-bands"];

type Band = [upper: number, rate: number];
const scotlandBands: Band[] = [[145000, 0], [250000, .02], [325000, .05], [750000, .10], [Infinity, .12]];
const stampDutyBands: Band[] = [[125000, 0], [250000, .02], [925000, .05], [1500000, .10], [Infinity, .12]];
const walesBands: Band[] = [[225000, 0], [400000, .06], [750000, .075], [1500000, .10], [Infinity, .12]];
const walesHigherBands: Band[] = [[180000, .05], [250000, .085], [400000, .10], [750000, .125], [1500000, .15], [Infinity, .17]];

function bandTax(price: number, bands: Band[], surcharge = 0) {
  let total = 0;
  let lower = 0;
  for (const [upper, rate] of bands) {
    total += Math.max(0, Math.min(price, upper) - lower) * (rate + surcharge);
    if (price <= upper) break;
    lower = upper;
  }
  return total;
}

const priceInput = whole("price", "Residential purchase price (£, whole pounds)", 1, 100_000_000);
const propertyType = choice("buyer", "Purchase treatment", { standard: "Standard residential", first: "Qualifying first-time buyer", additional: "Additional dwelling rates apply" });
const propertyLinks = ["mortgage-calculator", "scottish-lbtt-calculator", "stamp-duty-calculator", "welsh-land-transaction-tax-calculator"];
const taxTerms = (relief: [string, string, string]): [string, string, string][] => [
  ["Purchase price", "The consideration used in this model.", "£300,000 for a single home."],
  ["Tax band", "A slice of the purchase price taxed at one rate.", "A £50,000 slice at 5% contributes £2,500."], relief
];

function roundDownToPound(tax: number) {
  return Math.floor(Math.round(tax * 100) / 100);
}

const studentThresholds: Record<string, number> = { none: Infinity, plan1: 26900, plan2: 29385, plan4: 33795, plan5: 25000 };

function loanAmounts({ income, plan, postgraduate }: Values) {
  const annual = Number(income);
  return {
    undergraduate: Math.max(0, annual - studentThresholds[String(plan)]) * .09,
    postgraduate: postgraduate === "yes" ? Math.max(0, annual - 21000) * .06 : 0
  };
}

export const phaseThreeStatutory = [
  phaseThreeEntry({
    slug: "holiday-entitlement-calculator", name: "UK Holiday Entitlement Calculator", category: financial,
    description: "Estimate statutory full-year annual leave in days for regular full-time or part-time working patterns in Great Britain.",
    inputs: [whole("days", "Regular working days per week", 1, 7)],
    solve: ({ days }) => unit(Math.min(Number(days) * 5.6, 28), "days"),
    label: "Statutory annual leave estimate",
    history: "The Working Time Regulations established statutory paid annual leave in Great Britain. The current rules distinguish regular work patterns from irregular-hours and part-year accrual.",
    method: "Multiply regular working days per week by 5.6. Cap the result at 28 days.",
    terms: [["Statutory leave", "The minimum paid leave under the rules used here.", "5.6 weeks."], ["Regular workweek", "Your normal number of working days each week.", "3 days per week."], ["Bank holidays", "Public holidays that can count toward the total.", "A paid bank holiday may use one leave day."]],
    sample: { days: 3 }, expected: "16.8 days", example: "A regular three-day workweek gives 3 × 5.6 = 16.8 days of statutory leave for the full leave year.",
    limits: "For regular whole working days across a complete leave year in Great Britain. Excludes partial leave years, irregular hours, part-year contracts, carry-over, Northern Ireland and any contractual top-up.",
    sources: [holiday], related: ["holiday-pay-calculator", "pro-rata-salary-calculator"]
  }),
  phaseThreeEntry({
    slug: "holiday-pay-calculator", name: "UK Fixed-Pay Holiday Pay Calculator", category: financial,
    description: "Estimate gross pay for annual leave using fixed weekly pay and the number of paid holiday days taken.",
    inputs: [amount("weekly", "Fixed gross pay per week (£)"), whole("days", "Regular working days per week", 1, 7), numberInput("leave", "Paid leave days taken", 0, 28)],
    solve: ({ weekly, days, leave }) => gbp(Number(weekly) / Number(days) * Number(leave)),
    label: "Estimated gross holiday pay",
    history: "Paid leave rules provide a week's pay for a week of statutory holiday. Separate reference-period rules apply when hours or pay vary.",
    method: "Divide fixed weekly gross pay by equal-length working days per week, then multiply by paid leave days taken.",
    terms: [["Weekly gross pay", "Fixed pay before deductions for a regular week.", "£480 per week."], ["Paid leave day", "A usual working day covered by paid holiday.", "Two days from a four-day week."], ["Daily pay equivalent", "Weekly pay divided by working days.", "£480 ÷ 4 = £120 per day."]],
    sample: { weekly: 480, days: 4, leave: 2 }, expected: "£240.00", example: "At £480 for four equal working days, two paid holiday days are worth £240 gross.",
    limits: "Fixed pay and equal-length regular days only. Excludes variable pay, commissions, overtime, irregular or part-year work, rolled-up holiday pay and payroll deductions. Salaried holiday pay is generally included in regular salary.",
    sources: [holidayPay], related: ["holiday-entitlement-calculator", "pro-rata-salary-calculator"]
  }),
  phaseThreeEntry({
    slug: "student-loan-repayment-calculator", name: "UK Student Loan Repayment Calculator 2026/27", category: financial,
    description: "Estimate annual student loan repayments for Plans 1, 2, 4 and 5, with an optional postgraduate loan, using 2026/27 UK thresholds.",
    inputs: [
      amount("income", "Annual earnings for student loan purposes (£)"),
      choice("plan", "Undergraduate repayment plan", { plan2: "Plan 2", plan1: "Plan 1", plan4: "Plan 4", plan5: "Plan 5", none: "No undergraduate loan" }),
      choice("postgraduate", "Postgraduate loan", { no: "No", yes: "Yes, postgraduate loan applies" })
    ],
    solve: values => {
      const deductions = loanAmounts(values);
      return gbp(deductions.undergraduate + deductions.postgraduate);
    },
    label: "Estimated annual loan deductions",
    history: "Income-contingent UK student loan repayments depend on the repayment plan. The undergraduate plans and postgraduate loan use different thresholds or rates.",
    method: "Calculate 9% of earnings above the selected undergraduate threshold: £26,900 (Plan 1), £29,385 (Plan 2), £33,795 (Plan 4) or £25,000 (Plan 5). If applicable, add 6% of earnings above £21,000 for the postgraduate loan.",
    terms: [["Repayment threshold", "Annual earnings above which a repayment starts.", "Plan 2: £29,385 in 2026/27."], ["Repayment rate", "Percentage applied to earnings above the threshold.", "£1,000 above threshold at 9% costs £90."], ["Postgraduate loan", "A separate deduction that can be due alongside undergraduate deductions.", "6% above £21,000."]],
    sample: { income: 39385, plan: "plan2", postgraduate: "no" }, expected: "£900.00", example: "With £39,385 earnings and Plan 2, the excess over £29,385 is £10,000. The annual estimate is £900.",
    limits: "An annualised UK estimate for 6 April 2026 to 5 April 2027. Actual payroll deductions use each pay period and employer rounding. Separate jobs, overseas repayments, balances, refunds and multiple undergraduate plan notices are excluded.",
    sources: [loanRates, ["GOV.UK: repaying your student loan", "https://www.gov.uk/repaying-your-student-loan/what-you-pay"]], related: ["income-tax-calculator", "pro-rata-salary-calculator"],
    chart: values => {
      const deductions = loanAmounts(values);
      const amounts = [
        { label: "Undergraduate loan", value: deductions.undergraduate },
        { label: "Postgraduate loan", value: deductions.postgraduate }
      ];
      return {
        heading: "Annual student loan deductions by type",
        description: "Compare each selected loan's annual deduction in pounds.",
        rows: amounts.map(row => ({ ...row, display: gbp(row.value) }))
      };
    },
    chartGuide: "The two bars show undergraduate and postgraduate deductions separately. Their amounts are added for the annual estimate."
  }),
  phaseThreeEntry({
    slug: "scottish-lbtt-calculator", name: "Scottish LBTT Calculator", category: financial,
    description: "Estimate Scottish residential Land and Buildings Transaction Tax, including qualifying first-time buyer relief or the Additional Dwelling Supplement.",
    inputs: [priceInput, propertyType],
    solve: ({ price, buyer }) => {
      const value = Number(price);
      const standard = bandTax(value, scotlandBands);
      const relief = buyer === "first" ? Math.min(standard, 600) : 0;
      return gbp(roundDownToPound(standard - relief + (buyer === "additional" && value >= 40000 ? value * .08 : 0)));
    },
    label: "Estimated Scottish LBTT including any selected ADS",
    history: "Scotland introduced Land and Buildings Transaction Tax in April 2015, replacing Stamp Duty Land Tax for Scottish transactions.",
    method: "Apply the residential rates to each price slice. Subtract up to £600 for qualifying first-time buyers, or add 8% of the whole price for a qualifying additional purchase of £40,000 or more. Round down to a whole pound.",
    terms: taxTerms(["Additional Dwelling Supplement", "A separate charge on the full purchase price when applicable.", "8% of £200,000 is £16,000."]),
    sample: { price: 200000, buyer: "first" }, expected: "£500.00", example: "A qualifying £200,000 first purchase has £1,100 standard LBTT and £600 relief, leaving £500.",
    limits: "Current broad residential rules as checked in December 2026. Choose the treatment only after checking eligibility. Excludes historic or transitional rates, leases, linked transactions and other reliefs.",
    sources: [lbtt, lbttRelief, ads], related: propertyLinks.filter(slug => slug !== "scottish-lbtt-calculator")
  }),
  phaseThreeEntry({
    slug: "stamp-duty-calculator", name: "Stamp Duty Calculator (England and NI)", category: financial,
    description: "Estimate residential Stamp Duty Land Tax in England or Northern Ireland using standard, first-time buyer, additional-property and non-resident rates.",
    inputs: [priceInput, propertyType, choice("residence", "SDLT non-resident surcharge", { no: "Does not apply", yes: "Applies" })],
    solve: ({ price, buyer, residence }) => {
      const value = Number(price);
      const relief = buyer === "first" && value <= 500000;
      const bands: Band[] = relief ? [[300000, 0], [Infinity, .05]] : stampDutyBands;
      const extra = (buyer === "additional" ? 5 : 0) + (residence === "yes" ? 2 : 0);
      return gbp(roundDownToPound(bandTax(value, bands, value >= 40000 ? extra / 100 : 0)));
    },
    label: "Estimated residential Stamp Duty Land Tax",
    history: "Stamp Duty Land Tax uses a slice-based residential structure. The currently modelled thresholds apply from April 2025.",
    method: "Tax each slice at its band rate. The qualifying first-time schedule applies up to £500,000. Add the 5-point additional-property or 2-point non-resident surcharge at £40,000 or more when selected. Round down to a whole pound.",
    terms: taxTerms(["First-time buyer relief", "A reduced schedule when all eligibility conditions and the price cap are met.", "A qualifying £350,000 purchase pays 5% on £50,000."]),
    sample: { price: 350000, buyer: "first", residence: "no" }, expected: "£2,500.00", example: "For a qualifying first-time purchase at £350,000, 5% of the £50,000 above £300,000 gives £2,500.",
    limits: "Residential purchase estimates under the rates effective from April 2025 as checked in December 2026. Excludes lease rent, linked or corporate transactions, refunds, other reliefs and historic rates. The SDLT residence test is distinct from general tax residence.",
    sources: [sdlt, ["HMRC: Stamp Duty Land Tax calculation and rounding", "https://www.gov.uk/hmrc-internal-manuals/stamp-duty-land-tax-manual/sdltm00050"]], related: propertyLinks.filter(slug => slug !== "stamp-duty-calculator")
  }),
  phaseThreeEntry({
    slug: "welsh-land-transaction-tax-calculator", name: "Welsh Land Transaction Tax Calculator", category: financial,
    description: "Estimate Welsh residential Land Transaction Tax using the main or higher purchase rates.",
    inputs: [priceInput, choice("rate", "Residential rates", { main: "Main residential rates", higher: "Higher residential rates apply" })],
    solve: ({ price, rate }) => {
      const value = Number(price);
      return gbp(bandTax(value, rate === "higher" && value >= 40000 ? walesHigherBands : walesBands));
    },
    label: "Estimated Welsh Land Transaction Tax",
    history: "Land Transaction Tax replaced Stamp Duty Land Tax in Wales on 1 April 2018. The Welsh Government sets separate main and higher residential bands.",
    method: "Apply the selected rates only to the part of the price in each band. This model uses the main schedule effective from October 2022 and the higher schedule effective from December 2024 for applicable purchases of at least £40,000.",
    terms: taxTerms(["Higher residential rates", "A separate band schedule used when the purchase meets the higher-rate conditions.", "The first higher-rate band is 5% up to £180,000."]),
    sample: { price: 280000, rate: "main" }, expected: "£3,300.00", example: "At the main rates on £280,000, the first £225,000 is at 0% and £55,000 is at 6%, giving £3,300.",
    limits: "Current schedules as checked in December 2026. Wales has no separate first-time buyer relief. Excludes rents, mixed use, historic periods, complex ownership and specific reliefs.",
    sources: [ltt, ["Welsh Revenue Authority: higher rates overview", "https://www.gov.wales/higher-rates-land-transaction-tax-overview"]], related: propertyLinks.filter(slug => slug !== "welsh-land-transaction-tax-calculator")
  }),
  phaseThreeEntry({
    slug: "water-bill-calculator", name: "UK Metered Water Bill Calculator", category: dailyLife,
    description: "Estimate a metered household water and sewerage bill in pounds using consumption, supplier tariffs and standing charges.",
    inputs: [amount("water", "Water used (m³)"), amount("sewer", "Billable sewerage volume (m³)"), amount("waterRate", "Water rate (£ per m³)"), amount("sewerRate", "Sewerage rate (£ per m³)"), amount("fixed", "Total fixed charges for the period (£)")],
    solve: ({ water, sewer, waterRate, sewerRate, fixed }) => gbp(Number(water) * Number(waterRate) + Number(sewer) * Number(sewerRate) + Number(fixed)),
    label: "Estimated water and sewerage bill",
    history: "Metered household bills can charge for the volume of water supplied and wastewater handled, alongside fixed charges. Tariffs depend on the supplier and location.",
    method: "Multiply supplied water and billable sewerage volumes by their own unit rates. Add the fixed charges for the same billing period.",
    terms: [["Cubic metre", "One thousand litres of water.", "12 m³ equals 12,000 litres."], ["Billable sewerage", "The wastewater volume your supplier charges for.", "Enter the billed figure rather than assuming all water returns to the sewer."], ["Fixed charges", "Charges due regardless of use for the selected period.", "£15 across water and sewerage."]],
    sample: { water: 12, sewer: 10, waterRate: 2, sewerRate: 3, fixed: 15 }, expected: "£69.00", example: "12 m³ at £2 plus 10 m³ at £3 plus £15 fixed charges totals £69.",
    limits: "Use your own tariff and matching bill period. This model excludes discounts, tiered charges and unmetered bills, including household charges collected with Council Tax.",
    sources: [["Ofwat: water bills", "https://www.ofwat.gov.uk/households/your-water-bill/"]], related: ["gas-meter-to-kwh-calculator", "electricity-cost-calculator"]
  })
];
