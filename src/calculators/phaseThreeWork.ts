import type { CalculatorInputConfig } from "@/types/calculatorTypes";
import { amount, choice, dailyLife, dateTime, financial, gbp, maths, percent, phaseThreeEntry, positive, unit, whole, type Reference } from "./phaseThreeDefinition";
import { numberInput, sources, type Values } from "./phaseTwoDefinition";

const dayMs = 86_400_000;
const calendar: Reference = ["ISO: date and time formats", "https://www.iso.org/iso-8601-date-and-time-format.html"];
const work: Reference = ["GOV.UK: working hours and overtime", "https://www.gov.uk/overtime-your-rights"];
const prices: Reference = ["ONS: inflation and price indices", "https://www.ons.gov.uk/economy/inflationandpriceindices"];
const mathematics = [sources.maths];

function calendarError(value: string) {
  const date = utcDate(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return "Enter a valid calendar date.";
  }
  return value < "1900-01-01" || value > "2100-12-31" ? "Enter a date from 1900 through 2100." : undefined;
}

function dateField(name: string, label: string): CalculatorInputConfig {
  return {
    name, label, type: "date", required: true,
    validate: calendarError
  };
}

function utcDate(value: string | number) {
  return new Date(String(value) + "T00:00:00Z");
}

function workingDays(start: Date, end: Date) {
  const span = Math.round((end.getTime() - start.getTime()) / dayMs) + 1;
  const completeWeeks = Math.floor(span / 7) * 5;
  let remaining = 0;
  for (let offset = 0; offset < span % 7; offset += 1) {
    const day = (start.getUTCDay() + offset) % 7;
    if (day >= 1 && day <= 5) remaining += 1;
  }
  return completeWeeks + remaining;
}

function isoWeek(date: Date) {
  const thursday = new Date(date);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  const weekYear = thursday.getUTCFullYear();
  const ordinal = Math.round((thursday.getTime() - Date.UTC(weekYear, 0, 1)) / dayMs);
  const week = Math.floor(ordinal / 7) + 1;
  return String(weekYear) + "-W" + String(week).padStart(2, "0");
}

function shiftMinutes({ startHour, startMinute, endHour, endMinute }: Values) {
  const start = +startHour * 60 + +startMinute;
  const end = +endHour * 60 + +endMinute;
  return (end - start + 1440) % 1440;
}

export const phaseThreeWork = [
  phaseThreeEntry({
    slug: "working-days-calculator", name: "Working Days Between Dates Calculator", category: dateTime,
    description: "Count Monday-to-Friday working days between two dates, including eligible start and end days.",
    inputs: [
      dateField("start", "Start date"),
      { ...dateField("end", "End date"), validate: (value, values) => calendarError(value) ?? (values.start && value < values.start ? "The end date cannot be before the start date." : undefined) }
    ],
    solve: ({ start, end }) => unit(workingDays(utcDate(start), utcDate(end)), "weekdays"),
    label: "Monday-to-Friday days",
    history: "Five-day workweek schedules distinguish business weekdays from elapsed calendar days. This tool makes its date inclusion rule explicit.",
    method: "Count five weekdays per complete seven-day period, then check the remaining dates individually. Include both endpoints when they are weekdays.",
    terms: [["Weekday", "A Monday through Friday in this model.", "Saturday is excluded."], ["Inclusive range", "Both dates are considered.", "A Monday-to-Monday interval includes both Mondays."], ["Bank holiday", "A public holiday whose date can vary by nation.", "A weekday bank holiday is still counted here."]],
    sample: { start: "2026-12-07", end: "2026-12-14" }, expected: "6 weekdays", example: "Monday 7 December through Monday 14 December 2026 includes six weekdays.",
    limits: "Excludes weekends only. Subtract any public holidays, site closures or non-working weekdays separately. Do not use for statutory filing or payment deadlines.",
    sources: [calendar, ["GOV.UK: UK bank holidays", "https://www.gov.uk/bank-holidays"]], related: ["date-calculator", "iso-week-number-calculator"]
  }),
  phaseThreeEntry({
    slug: "iso-week-number-calculator", name: "ISO Week Number Calculator", category: dateTime,
    description: "Find the ISO week-year and week number for a calendar date using Monday-start weeks.",
    inputs: [dateField("date", "Calendar date")],
    solve: ({ date }) => isoWeek(utcDate(date)), label: "ISO week and week-year",
    history: "ISO 8601 standardises calendar and week date formats to make dates interpretable across countries and systems.",
    method: "Find the Thursday in the selected Monday-start week. Its calendar year sets the ISO week-year. Count weeks from the first Thursday of that year.",
    terms: [["ISO week", "A seven-day period starting on Monday.", "2020-W53 begins on Monday 28 December 2020."], ["Week-year", "The year assigned by the week-number rules.", "Friday 1 January 2021 belongs to week-year 2020."], ["Week one", "The week containing the first Thursday of the year.", "It also contains 4 January."]],
    sample: { date: "2021-01-01" }, expected: "2020-W53", example: "1 January 2021 is in ISO week 53 of 2020 because that week's Thursday is 31 December 2020.",
    limits: "Uses ISO week dates for 1900–2100. Some organisations use different payroll, calendar or fiscal weeks.",
    sources: [calendar], related: ["working-days-calculator", "date-calculator"]
  }),
  phaseThreeEntry({
    slug: "shift-hours-calculator", name: "Shift Hours and Break Calculator", category: dateTime,
    description: "Calculate payable shift hours from 24-hour start and finish times and an unpaid break, including overnight shifts.",
    inputs: [
      whole("startHour", "Start hour (24-hour clock)", 0, 23), whole("startMinute", "Start minute", 0, 59),
      whole("endHour", "Finish hour (24-hour clock)", 0, 23), whole("endMinute", "Finish minute", 0, 59),
      {
        ...whole("breakMinutes", "Unpaid break (minutes)", 0, 1439),
        validate: (value, values) => !Number.isInteger(Number(value)) ? "Enter a whole number."
          : Number(value) > shiftMinutes(values) ? "The break cannot exceed the shift duration." : undefined
      }
    ],
    solve: values => unit((shiftMinutes(values) - Number(values.breakMinutes)) / 60, "hours"),
    label: "Paid shift hours in decimal form",
    history: "Time records track start, finish and breaks. Decimal hours translate clock time into an amount suitable for multiplying by an hourly rate.",
    method: "Find the difference between start and finish, treating an earlier finish as the next day. Subtract unpaid break minutes and divide by 60.",
    terms: [["Overnight shift", "A shift ending after midnight.", "22:00 to 06:00 spans eight hours."], ["Unpaid break", "Minutes deducted from elapsed shift time.", "30 minutes."], ["Decimal hour", "A fractional share of one hour.", "30 minutes = 0.5 hours."]],
    sample: { startHour: 22, startMinute: 0, endHour: 6, endMinute: 0, breakMinutes: 30 }, expected: "7.5 hours", example: "22:00 to 06:00 is eight hours. Subtracting 30 minutes gives 7.5 paid hours.",
    limits: "Identical start and finish indicate zero duration. Supports one shift under 24 hours and ignores daylight-saving clock changes and payroll rounding.",
    sources: [calendar, work], related: ["time-duration-calculator", "overtime-pay-calculator"]
  }),
  phaseThreeEntry({
    slug: "overtime-pay-calculator", name: "Overtime Pay Calculator", category: financial,
    description: "Estimate gross pay including regular hours and overtime, at the hourly rate and multiplier you enter.",
    inputs: [amount("rate", "Gross basic hourly rate (£)"), numberInput("regular", "Regular paid hours", 0, 168), numberInput("extra", "Overtime hours", 0, 168), numberInput("multiplier", "Overtime rate multiplier", 0, 10)],
    solve: ({ rate, regular, extra, multiplier }) => gbp(+rate * (+regular + +extra * +multiplier)), label: "Estimated gross pay",
    history: "Overtime policies may pay a normal or enhanced rate for additional hours. The rate in this tool comes from the user's agreed terms.",
    method: "Multiply regular hours by the basic hourly rate, then add overtime hours multiplied by the basic rate and the entered multiplier.",
    terms: [["Basic hourly rate", "Pay per regular hour before deductions.", "£12 per hour."], ["Overtime multiplier", "How the contract adjusts the rate.", "1.5 means time and a half."], ["Gross pay", "Total before taxes and other deductions.", "£480 regular plus £90 overtime."]],
    sample: { rate: 12, regular: 40, extra: 5, multiplier: 1.5 }, expected: "£570.00", example: "40 hours at £12 plus five hours at £18 gives £570 gross.",
    limits: "Check your employment contract for rates and qualifying hours. This tool does not decide overtime rights, minimum wage compliance or net payroll.",
    sources: [work], related: ["shift-hours-calculator", "hourly-to-salary-calculator"]
  }),
  phaseThreeEntry({
    slug: "profit-margin-calculator", name: "Gross Profit Margin Calculator", category: financial,
    description: "Calculate gross profit margin as a percentage of revenue from sales and direct costs.",
    inputs: [positive("sales", "Sales revenue (£)"), amount("cost", "Direct cost of sales (£)")],
    solve: ({ sales, cost }) => percent((+sales - +cost) / +sales * 100), label: "Gross profit margin",
    history: "Gross margin measures profit against selling revenue, while markup measures the same spread against cost. The distinction matters in pricing.",
    method: "Subtract direct costs from sales. Divide the result by sales and multiply by 100.",
    terms: [["Sales revenue", "Income from the relevant sales.", "£5,000."], ["Cost of sales", "Direct costs of producing those sales.", "£3,000."], ["Gross margin", "Gross profit as a share of revenue.", "£2,000 ÷ £5,000 = 40%."]],
    sample: { sales: 5000, cost: 3000 }, expected: "40%", example: "£5,000 of sales less £3,000 in direct costs gives £2,000 gross profit, a 40% margin.",
    limits: "Use consistent VAT treatment and match costs with sales from the same period. Excludes overheads, interest and taxes.",
    sources: mathematics, related: ["markup-calculator", "break-even-revenue-calculator"]
  }),
  phaseThreeEntry({
    slug: "markup-calculator", name: "Markup Price Calculator", category: financial,
    description: "Set a selling price in pounds from cost and a target markup percentage.",
    inputs: [amount("cost", "Unit cost (£)"), numberInput("markup", "Markup on cost (%)", 0, 10000)],
    solve: ({ cost, markup }) => gbp(+cost * (1 + +markup / 100)), label: "Selling price",
    history: "Markup prices are set by adding a share of cost. Retail margin uses the final selling price as its denominator, so the two percentages differ.",
    method: "Multiply cost by one plus the markup percentage divided by 100.",
    terms: [["Unit cost", "The cost of one item on the selected tax basis.", "£40."], ["Markup", "The added amount as a share of cost.", "25% of £40 is £10."], ["Selling price", "Cost plus the entered markup.", "£40 + £10 = £50."]],
    sample: { cost: 40, markup: 25 }, expected: "£50.00", example: "£40 cost × 1.25 gives a selling price of £50.",
    limits: "Assumes a uniform markup and excludes fees and any taxes absent from the input cost. A target markup is different from a target margin.",
    sources: mathematics, related: ["profit-margin-calculator", "vat-calculator"]
  }),
  phaseThreeEntry({
    slug: "reverse-percentage-calculator", name: "Reverse Percentage Calculator", category: maths,
    description: "Recover an original amount after a known percentage increase or decrease.",
    inputs: [amount("final", "Amount after the change"), choice("direction", "Change direction", { increase: "Increase", decrease: "Decrease" }), {
      ...numberInput("rate", "Percentage change (%)", 0, 10000),
      validate: (value, values) => values.direction === "decrease" && Number(value) >= 100 ? "A decrease must be below 100% to recover the original." : undefined
    }],
    solve: ({ final, direction, rate }) => +final / (1 + (direction === "increase" ? 1 : -1) * +rate / 100), label: "Original amount",
    history: "Reverse percentage calculations undo a proportional change. They are used when the result and the percentage adjustment are known but the starting amount is missing.",
    method: "Divide the final amount by one plus the increase fraction, or one minus the decrease fraction.",
    terms: [["Original amount", "The quantity before the stated change.", "100 before a 20% decrease."], ["Final amount", "The result after the change.", "80 after a 20% decrease."], ["Multiplier", "The factor that applied the change.", "An 80% remainder gives a multiplier of 0.8."]],
    sample: { final: 80, direction: "decrease", rate: 20 }, expected: "100", example: "An amount of 80 after a 20% reduction came from 80 ÷ 0.8 = 100.",
    limits: "For a single known adjustment. A 100% decrease loses the original information. Rounding on the final amount can make the original approximate.",
    sources: mathematics, related: ["percentage-change-calculator", "discount-calculator"]
  }),
  phaseThreeEntry({
    slug: "sales-commission-calculator", name: "Sales Commission Calculator", category: financial,
    description: "Estimate gross commission and fixed base pay combined from eligible sales and a flat commission rate.",
    inputs: [amount("sales", "Eligible sales (£)"), numberInput("rate", "Commission rate (%)", 0, 100), amount("base", "Fixed base pay for the same period (£)")],
    solve: ({ sales, rate, base }) => gbp(+base + +sales * +rate / 100), label: "Estimated gross pay including commission",
    history: "Commission links compensation to eligible sales. A flat-rate model applies one agreed percentage to every eligible pound.",
    method: "Multiply eligible sales by the rate as a fraction, then add fixed base pay for the same period.",
    terms: [["Eligible sales", "Sales counted under the commission agreement.", "£10,000 after excluded refunds."], ["Commission rate", "Share of eligible sales paid as commission.", "5%."], ["Fixed base", "Pay that does not change with sales in this model.", "£1,500 for the period."]],
    sample: { sales: 10000, rate: 5, base: 1500 }, expected: "£2,000.00", example: "5% of £10,000 is £500. Adding £1,500 fixed pay gives £2,000 gross.",
    limits: "Excludes tiered commissions, caps, deductions and reversals unless already reflected in eligible sales.",
    sources: [sources.maths, ["GOV.UK: understanding your pay", "https://www.gov.uk/understanding-your-pay"]], related: ["overtime-pay-calculator", "income-tax-calculator"]
  }),
  phaseThreeEntry({
    slug: "inflation-price-calculator", name: "Inflation Price Projection Calculator", category: financial,
    description: "Project a future price in pounds from an assumed constant annual inflation rate over multiple years.",
    inputs: [amount("price", "Price today (£)"), numberInput("rate", "Assumed annual inflation (%)", -99, 100), numberInput("years", "Years from today", 0, 100)],
    solve: ({ price, rate, years }) => gbp(+price * (1 + +rate / 100) ** +years), label: "Projected future price",
    history: "Published inflation indices track price changes across a basket of goods. A fixed-rate projection applies a planning assumption to one starting price.",
    method: "Multiply today's price by one plus the inflation fraction, raised to the number of years.",
    terms: [["Inflation", "A rise in prices measured over a period.", "3% a year in this scenario."], ["Compounding", "Applying the next year's increase to the new price.", "£100 → £103 → £106.09."], ["Deflation", "A fall in the modelled price level.", "A negative rate reduces the result."]],
    sample: { price: 100, rate: 3, years: 2 }, expected: "£106.09", example: "£100 × 1.03² gives a projected price of £106.09 after two years.",
    limits: "An illustrative constant-rate scenario. Individual prices can move differently from the published CPI, and actual inflation varies.",
    sources: [prices, sources.maths], related: ["compound-interest-calculator", "percentage-change-calculator"]
  }),
  phaseThreeEntry({
    slug: "recipe-cost-per-serving-calculator", name: "Recipe Cost per Serving Calculator", category: dailyLife,
    description: "Estimate gross ingredient cost per serving from a recipe's total ingredient cost and portion count.",
    inputs: [amount("cost", "Total ingredient cost used (£)"), whole("servings", "Servings produced", 1, 10000)],
    solve: ({ cost, servings }) => gbp(+cost / +servings), label: "Ingredient cost per serving",
    history: "Recipe costing translates a batch cost into portions. It helps when ingredient packs are bought in quantities larger than the amount used.",
    method: "Divide the total cost of the quantities used in the recipe by the number of servings produced.",
    terms: [["Batch cost", "Cost of the ingredients used in the whole recipe.", "£9 in one batch."], ["Yield", "Actual number of servings produced.", "Six servings."], ["Portion cost", "Batch cost divided by yield.", "£9 ÷ 6 = £1.50."]],
    sample: { cost: 9, servings: 6 }, expected: "£1.50", example: "A recipe using £9 of ingredients to make six portions costs £1.50 per serving.",
    limits: "Excludes energy, labour, packaging and overheads. Use the cost of the ingredients used rather than the cost of whole packs unless fully used.",
    sources: mathematics, related: ["recipe-scaling-calculator", "unit-price-calculator"]
  })
];
