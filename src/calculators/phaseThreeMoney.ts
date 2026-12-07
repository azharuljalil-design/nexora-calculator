import { amount, financial, gbp, percent, phaseThreeEntry, positive, unit, whole, type CalculatorChart, type Reference } from "./phaseThreeDefinition";
import { numberInput, sources } from "./phaseTwoDefinition";

const budget: Reference = ["MoneyHelper: budget planner", "https://www.moneyhelper.org.uk/en/everyday-money/budgeting/budget-planner"];
const saving: Reference = ["MoneyHelper: how to save", "https://www.moneyhelper.org.uk/en/savings/how-to-save"];
const ratio: Reference = sources.maths;
const rent: Reference = ["ONS: private rent and house prices", "https://www.ons.gov.uk/peoplepopulationandcommunity/housing"];
const property: Reference = ["HM Land Registry: UK House Price Index", "https://www.gov.uk/government/collections/uk-house-price-index-reports"];
const earned = () => amount("income", "Monthly take-home income (£)");
const price = () => positive("price", "Property purchase price (£)");

function moneyChart(heading: string, description: string, entries: [string, number][]): CalculatorChart {
  return { heading, description, rows: entries.map(([label, value]) => ({ label, value, display: gbp(value) })) };
}

export const phaseThreeMoney = [
  phaseThreeEntry({
    slug: "monthly-budget-calculator", name: "Monthly Budget Surplus Calculator", category: financial,
    description: "Calculate monthly money left over or a budget shortfall from take-home income, essential bills, flexible spending and savings commitments.",
    inputs: [earned(), amount("bills", "Essential bills (£)"), amount("flexible", "Flexible spending (£)"), amount("saving", "Planned savings (£)")],
    solve: ({ income, bills, flexible, saving }) => gbp(+income - +bills - +flexible - +saving),
    label: "Monthly amount left after commitments",
    history: "Household budgets use a common accounting period so recurring income can be compared with fixed and flexible outgoings.",
    method: "Subtract essential bills, flexible spending and planned savings from take-home income. A negative result is a shortfall.",
    terms: [["Take-home income", "Income available after deductions.", "£2,000 a month."], ["Flexible spending", "Expenses you may be able to change.", "£350 for eating out and other purchases."], ["Budget surplus", "The amount left after the listed commitments.", "£2,000 − £1,700 = £300."]],
    sample: { income: 2000, bills: 1200, flexible: 350, saving: 150 }, expected: "£300.00", example: "£2,000 less £1,200 bills, £350 flexible spending and £150 savings leaves £300.",
    limits: "Use monthly averages for irregular bills. This uses take-home income, and unentered expenses will reduce the real surplus.",
    sources: [budget], related: ["emergency-fund-calculator", "rent-budget-calculator"],
    chart: ({ income, bills, flexible, saving }) => moneyChart("Monthly income and commitments", "Each bar uses pounds per month.", [["Income", +income], ["Bills", +bills], ["Flexible spending", +flexible], ["Planned savings", +saving]]),
    chartGuide: "Compare income with individual commitments in pounds per month. The result subtracts all commitments from income."
  }),
  phaseThreeEntry({
    slug: "emergency-fund-calculator", name: "Emergency Fund Calculator", category: financial,
    description: "Work out a cash emergency fund target from essential monthly expenses and your chosen number of months of cover.",
    inputs: [amount("expenses", "Essential monthly expenses (£)"), numberInput("months", "Months of cover to plan for", 0, 36)],
    solve: ({ expenses, months }) => gbp(+expenses * +months), label: "Emergency fund target",
    history: "Cash reserves have long been used to handle income gaps and unexpected bills. Expressing a reserve in months links the goal to household costs.",
    method: "Multiply one month of essential spending by the number of months of cover you choose.",
    terms: [["Essentials", "Costs you would still need to pay during an income gap.", "Housing, groceries and utilities."], ["Months of cover", "The length of spending your fund should cover.", "Three months."], ["Cash buffer", "The reserve calculated from those assumptions.", "£1,200 × 3 = £3,600."]],
    sample: { expenses: 1200, months: 3 }, expected: "£3,600.00", example: "Three months of £1,200 essential expenses gives a £3,600 target.",
    limits: "The appropriate cover depends on your circumstances. This does not account for interest, changes to expenses or benefits.",
    sources: [saving, budget], related: ["monthly-budget-calculator", "savings-goal-calculator"]
  }),
  phaseThreeEntry({
    slug: "savings-goal-calculator", name: "Monthly Savings Goal Calculator", category: financial,
    description: "Work out the monthly deposit needed to reach a savings target by a deadline, after taking existing savings into account.",
    inputs: [amount("goal", "Savings target (£)"), amount("balance", "Already saved (£)"), whole("months", "Months until target date", 1, 1200)],
    solve: ({ goal, balance, months }) => gbp(Math.ceil(Math.max(0, Math.round(+goal * 100) - Math.round(+balance * 100)) / +months) / 100),
    label: "Required monthly saving",
    history: "Regular savings plans split a lump-sum target into scheduled deposits. Fixed goals can be budgeted before choosing a savings product.",
    method: "Subtract existing savings from the target, floor the gap at zero, divide by the number of deposits and round up to the next penny.",
    terms: [["Target", "Total cash you want by the deadline.", "£5,000."], ["Starting balance", "Cash already available for this goal.", "£1,000."], ["Monthly saving", "Each recurring contribution.", "£4,000 divided by 10 months gives £400."]],
    sample: { goal: 5000, balance: 1000, months: 10 }, expected: "£400.00", example: "Starting at £1,000, save £400 each month for ten months to reach £5,000 without interest.",
    limits: "Assumes regular deposits and no interest, fees or withdrawals. Use the savings growth calculator to model interest.",
    sources: [saving], related: ["savings-calculator", "deposit-saving-time-calculator"]
  }),
  phaseThreeEntry({
    slug: "rent-budget-calculator", name: "Monthly Rent Budget Calculator", category: financial,
    description: "Estimate how much of your take-home pay is left for monthly rent after non-housing expenses and your chosen cash buffer.",
    inputs: [earned(), amount("expenses", "Monthly costs excluding rent (£)"), amount("buffer", "Monthly buffer to reserve (£)")],
    solve: ({ income, expenses, buffer }) => gbp(Math.max(0, +income - +expenses - +buffer)), label: "Cash available for monthly rent",
    history: "Rent budgeting starts with the cash available after other commitments. This complements market rent comparisons, which track prices rather than personal budgets.",
    method: "Subtract non-rent spending and your reserved buffer from monthly take-home income. Results below zero are displayed as £0 available.",
    terms: [["Take-home pay", "What arrives after payroll deductions.", "£2,200 per month."], ["Non-rent costs", "Bills and spending other than the rent itself.", "£1,100 including utilities."], ["Reserved buffer", "Monthly cash deliberately kept aside.", "£200."]],
    sample: { income: 2200, expenses: 1100, buffer: 200 }, expected: "£900.00", example: "£2,200 income less £1,100 other costs and a £200 buffer leaves £900 for rent.",
    limits: "A cash-flow estimate only. It does not model rent guarantees, landlord affordability rules, deposits or the cost of moving.",
    sources: [budget, rent], related: ["monthly-budget-calculator", "rent-increase-calculator"]
  }),
  phaseThreeEntry({
    slug: "rent-increase-calculator", name: "Rent Increase Calculator", category: financial,
    description: "Convert a proposed rent increase percentage into a new monthly rent in pounds.",
    inputs: [amount("rent", "Current monthly rent (£)"), numberInput("increase", "Proposed increase (%)", 0, 1000)],
    solve: ({ rent, increase }) => gbp(+rent * (1 + +increase / 100)), label: "Proposed monthly rent",
    history: "Rent indices compare price change in percentage terms, while tenancy budgets use actual cash payments. Applying a percentage translates between the two.",
    method: "Multiply current monthly rent by one plus the proposed percentage divided by 100.",
    terms: [["Current rent", "The original amount paid each month.", "£850."], ["Increase rate", "The uplift relative to current rent.", "5%."], ["Proposed rent", "The current rent plus the cash uplift.", "£850 + £42.50."]],
    sample: { rent: 850, increase: 5 }, expected: "£892.50", example: "A 5% increase on £850 adds £42.50, giving £892.50 per month.",
    limits: "This calculates the entered proposal only. Rent notices, limits and challenge procedures depend on tenancy and location.",
    sources: [rent, ratio], related: ["rent-budget-calculator", "percentage-change-calculator"]
  }),
  phaseThreeEntry({
    slug: "net-rental-yield-calculator", name: "Rental Yield Calculator", category: financial,
    description: "Estimate annual rental yield after entered running costs and vacant months using the total upfront property cost.",
    inputs: [positive("investment", "Purchase price plus upfront costs (£)"), amount("rent", "Monthly rent when occupied (£)"), whole("empty", "Vacant months per year", 0, 12), amount("costs", "Annual non-financing costs (£)")],
    solve: ({ investment, rent, empty, costs }) => percent((+rent * (12 - +empty) - +costs) / +investment * 100), label: "Net operating rental yield",
    history: "Property income is often compared with purchase cost using yield. Allowing for vacancies and outgoings makes an operating yield different from an advertised gross yield.",
    method: "Multiply monthly rent by occupied months, subtract annual running costs, then divide by upfront cost and multiply by 100.",
    terms: [["Vacancy", "Months with no rent collected.", "One vacant month leaves eleven paying months."], ["Operating costs", "Entered annual expenses before financing and tax.", "£1,200 for maintenance and management."], ["Net operating yield", "Annual operating income as a percentage of upfront cost.", "£9,000 ÷ £150,000 = 6%."]],
    sample: { investment: 150000, rent: 900, empty: 0, costs: 1800 }, expected: "6%", example: "£10,800 rent less £1,800 costs gives £9,000 operating income, or 6% of £150,000.",
    limits: "Excludes mortgage finance, tax and capital growth. Use annual costs that reflect your property. A negative yield represents a loss before financing.",
    sources: [property, ratio], related: ["mortgage-calculator", "property-price-per-square-metre-calculator"],
    chart: ({ rent, empty, costs }) => moneyChart("Annual rent and operating costs", "Each bar uses pounds per year before financing.", [["Rent collected", +rent * (12 - +empty)], ["Operating costs", +costs]]),
    chartGuide: "The bars compare annual rent collected and operating costs. The difference is the income used to calculate the yield."
  }),
  phaseThreeEntry({
    slug: "property-price-per-square-metre-calculator", name: "Property Price per Square Metre Calculator", category: financial,
    description: "Calculate the sale price or asking price per square metre of internal floor area for a home.",
    inputs: [price(), positive("area", "Comparable internal floor area (m²)")],
    solve: ({ price, area }) => gbp(+price / +area) + " per m²", label: "Property price per square metre",
    history: "Unit pricing makes different-sized properties easier to compare. Comparison depends on a consistent floor-area measurement standard.",
    method: "Divide the total property price by its comparable internal floor area in square metres.",
    terms: [["Internal floor area", "Measured floor space on a consistent basis.", "70 m²."], ["Price per square metre", "The property price divided by its size.", "£210,000 ÷ 70 = £3,000 per m²."], ["Comparable", "A property measured using a similar definition.", "Compare internal area with internal area."]],
    sample: { price: 210000, area: 70 }, expected: "£3,000.00 per m²", example: "A £210,000 home with 70 m² floorspace comes to £3,000 per m².",
    limits: "This is a comparison metric. Condition, tenure, outdoor space, location and the measurement basis can materially affect value.",
    sources: [property, sources.si], related: ["mortgage-calculator", "area-converter"]
  }),
  phaseThreeEntry({
    slug: "deposit-saving-time-calculator", name: "House Deposit Saving Time Calculator", category: financial,
    description: "Estimate how many monthly deposits it takes to reach a UK house deposit target from your existing savings.",
    inputs: [price(), numberInput("share", "Target deposit (%)", 0, 100), amount("saved", "Deposit already saved (£)"), numberInput("monthly", "Monthly deposit saving (£)", 0.01)],
    solve: ({ price, share, saved, monthly }) => {
      const gap = Math.max(0, Math.round(+price * +share) - Math.round(+saved * 100));
      const monthlyPence = Math.round(+monthly * 100);
      return unit(Math.ceil(gap / monthlyPence), "months");
    }, label: "Monthly deposits needed",
    history: "Homebuyers commonly express a deposit as a percentage of the purchase price. Turning the cash gap into deposit counts helps link the target to a saving plan.",
    method: "Apply the target percentage to the price, subtract existing savings, and divide the remaining gap by monthly savings. Round up to a whole monthly deposit.",
    terms: [["Target deposit", "The intended cash contribution to the purchase.", "10% of £180,000 is £18,000."], ["Savings gap", "The amount still needed.", "£18,000 less £6,000 = £12,000."], ["Deposit schedule", "The number of monthly contributions needed.", "£12,000 ÷ £500 needs 24 deposits."]],
    sample: { price: 180000, share: 10, saved: 6000, monthly: 500 }, expected: "24 months", example: "From £6,000 saved, a £180,000 home at 10% deposit leaves £12,000. It takes 24 monthly deposits of £500.",
    limits: "Assumes fixed price, regular deposits and no interest. Stamp duty, solicitors, moving costs and lender requirements are separate.",
    sources: [saving, property], related: ["savings-goal-calculator", "mortgage-calculator"]
  }),
  phaseThreeEntry({
    slug: "simple-interest-calculator", name: "Simple Interest Calculator", category: financial,
    description: "Calculate interest in pounds using an annual simple interest rate on an unchanged principal.",
    inputs: [amount("principal", "Starting principal (£)"), numberInput("rate", "Annual simple rate (%)", 0, 100), numberInput("years", "Term (years)", 0, 100)],
    solve: ({ principal, rate, years }) => gbp(+principal * +rate / 100 * +years), label: "Simple interest earned or charged",
    history: "Simple interest keeps the calculation base fixed, while compound interest adds accumulated interest to the calculation base.",
    method: "Multiply principal by the annual rate as a decimal and by time in years.",
    terms: [["Principal", "The original balance used throughout the calculation.", "£1,000."], ["Annual rate", "The interest percentage for one year.", "4% = 0.04."], ["Simple interest", "Interest calculated without adding prior interest to the principal.", "£40 a year on £1,000 at 4%."]],
    sample: { principal: 1000, rate: 4, years: 3 }, expected: "£120.00", example: "£1,000 × 0.04 × 3 years gives £120 in simple interest.",
    limits: "Assumes an unchanged balance and no compounding, fees, payments or tax.",
    sources: [ratio, saving], related: ["compound-interest-calculator", "savings-calculator"],
    chart: ({ principal, rate, years }) => moneyChart("Principal and simple interest", "The two parts add up to the final balance.", [["Principal", +principal], ["Simple interest", +principal * +rate / 100 * +years]]),
    chartGuide: "The bars compare the original principal and accumulated simple interest in pounds."
  }),
  phaseThreeEntry({
    slug: "break-even-revenue-calculator", name: "Break-Even Revenue Calculator", category: financial,
    description: "Estimate the sales revenue needed to cover fixed costs using a contribution margin percentage.",
    inputs: [amount("fixed", "Fixed costs for the period (£)"), numberInput("margin", "Contribution margin (%)", 0.01, 100)],
    solve: ({ fixed, margin }) => gbp(+fixed / (+margin / 100)), label: "Break-even revenue",
    history: "Cost-volume-profit analysis separates fixed expenses from costs that rise with sales. The contribution left by each pound of revenue pays for fixed expenses.",
    method: "Divide fixed costs by the contribution margin as a decimal.",
    terms: [["Fixed costs", "Costs modelled as unchanged with sales volume.", "£3,000 monthly rent and overheads."], ["Contribution margin", "Share of revenue left after variable costs.", "60% means 60p per £1 goes toward fixed costs."], ["Break-even", "The point where operating profit reaches zero.", "£3,000 ÷ 0.6 = £5,000 sales."]],
    sample: { fixed: 3000, margin: 60 }, expected: "£5,000.00", example: "A 60% contribution margin covers £3,000 of fixed costs at £5,000 of revenue.",
    limits: "Use fixed costs and a margin for the same period and sales mix. Prices, variable costs and capacity may change in practice.",
    sources: [ratio], related: ["profit-margin-calculator", "markup-calculator"]
  })
];
