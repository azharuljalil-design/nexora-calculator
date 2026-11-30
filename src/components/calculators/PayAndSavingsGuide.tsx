import Link from "next/link";

const payTerms = [
  ["Gross pay", "Pay before deductions.", "A £35,000 gross salary is not £35,000 of take-home pay."],
  ["Hourly equivalent", "Annual gross pay divided by the annual hours assumption.", "£52,000 ÷ (40 × 52) = £25 an hour."],
  ["Paid weeks", "The number of weeks represented in annual pay.", "Use 52 for a fully paid year; do not remove paid holiday weeks just because you are away from work."],
  ["Annual hours", "Weekly hours multiplied by the selected weeks.", "37.5 hours × 52 weeks = 1,950 hours."],
  ["Average monthly pay", "Annual gross pay divided by 12.", "£35,000 ÷ 12 = about £2,916.67 a month."],
  ["Net pay", "What remains after tax and other deductions.", "Use the separate UK Income Tax Calculator to estimate employment tax and National Insurance."]
];
const savingsTerms = [
  ["Starting savings", "The balance already saved at the start.", "£1,000 today is the starting balance, not a monthly deposit."],
  ["Monthly deposit", "A fixed contribution added at each month-end.", "£100 each month adds £1,200 over a year."],
  ["Nominal annual rate", "An annual rate before the effect of intra-year compounding.", "A nominal 6% gives a monthly rate of 6% ÷ 12 = 0.5%."],
  ["AER", "Annual Equivalent Rate: an annual rate that includes compounding.", "At 5% AER, £1,000 with no deposits becomes £1,050 after one year under this constant-rate model."],
  ["Compound interest", "Interest earned on both deposits and earlier interest.", "At 5% AER, £1,050 becomes £1,102.50 over the next full year with no deposits."],
  ["Total deposits", "The starting balance plus all later contributions.", "£1,000 + (£100 × 60 months) = £7,000 deposited over five years."],
  ["Estimated interest", "Projected balance minus deposits, before tax and charges.", "A £7,100 balance with £7,000 deposited contains £100 of interest."]
];

export function PayAndSavingsGuide({ slug }: { slug: string }) {
  const savings = slug === "savings-calculator";
  const fromAnnual = slug === "salary-to-hourly-calculator";
  if (!savings && !fromAnnual && slug !== "hourly-to-salary-calculator") return null;
  const title = savings ? "UK savings calculator guide: deposits, AER and compound growth" : fromAnnual ? "Salary to hourly calculator guide: understand your annual pay" : "Hourly to salary calculator guide: estimate gross UK earnings";
  const terms = savings ? savingsTerms : payTerms;
  return (
    <article aria-labelledby={`${slug}-guide`} className="space-y-8 text-base leading-7 text-slate-600">
      <header className="space-y-3"><h2 id={`${slug}-guide`} className="text-2xl font-bold text-slate-950">{title}</h2>
        <p>{savings ? "Estimate how a starting balance and regular monthly deposits could grow. Choose nominal annual rate or AER, enter a time horizon and compare total deposits with estimated interest. The chart and annual table use exactly the same projection as the result." : fromAnnual ? "Turn an annual salary into an hourly equivalent using your own weekly hours and paid weeks. This helps put salaried and hourly job offers on a common gross-pay basis, while keeping the schedule assumptions visible." : "Convert a gross hourly rate into weekly pay, average monthly pay and an annual salary equivalent. Enter the hours and paid weeks that match the job you want to model, including part-time or seasonal work."}</p>
      </header>
      <section className="space-y-3"><h3 className="text-lg font-semibold text-slate-900">{savings ? "A short savings-bank history" : "Why hourly pay matters in the UK"}</h3>
        <p>{savings ? "In 1810, Henry Duncan proposed a parish savings bank at Ruthwell in Scotland. The local museum records how that initiative became part of a wider savings-bank movement. Modern savings calculators apply compound-growth arithmetic to compare regular contributions and rate assumptions; they do not reproduce a particular bank’s account terms." : "The UK National Minimum Wage began on 1 April 1999. Comparing annual and hourly pay remains useful when reading job offers, but a simple salary conversion is not a legal minimum-wage check. Rules about eligible pay, working time and pay reference periods require a separate assessment."}</p>
      </section>
      <section className="space-y-3"><h3 className="text-lg font-semibold text-slate-900">Key terms with examples</h3>
        <p className="text-sm md:hidden">Scroll the table sideways to read the examples.</p>
        <div className="overflow-x-auto rounded-xl border border-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" role="region" aria-label="Terminology and examples" tabIndex={0}><table className="w-full min-w-[36rem] text-left text-sm leading-6">
          <caption className="sr-only">{savings ? "Savings" : "Pay conversion"} terminology and examples</caption>
          <thead className="bg-slate-100 text-slate-900"><tr><th scope="col" className="p-4">Term</th><th scope="col" className="p-4">Meaning</th><th scope="col" className="p-4">Example</th></tr></thead>
          <tbody>{terms.map(([term, meaning, example]) => <tr key={term} className="border-t border-slate-200"><th scope="row" className="p-4 font-semibold text-slate-900">{term}</th><td className="p-4">{meaning}</td><td className="p-4">{example}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="space-y-3"><h3 className="text-lg font-semibold text-slate-900">{savings ? "How the savings projection works" : "The conversion formulas"}</h3>
        {savings ? <><p>For a nominal annual rate r expressed as a decimal, monthly rate i = r ÷ 12. For AER, i = (1 + r)^(1/12) − 1. Each month, new balance = previous balance × (1 + i) + monthly deposit.</p><p>After n months, the same result can be written as P × (1 + i)^n + D × ((1 + i)^n − 1) ÷ i, where P is the starting balance and D is the month-end deposit. If the rate is zero, use P + D × n instead of dividing by i.</p><p>Choose AER when entering an advertised AER figure. Entering 5% AER as a 5% nominal rate would slightly overstate this model’s one-year return. The chart plots the balance and deposits separately; the table includes year zero and the end of each full year.</p></> : <><p>Annual hours = weekly hours × paid weeks. Hourly equivalent = annual salary ÷ annual hours. Going the other way, weekly pay = hourly rate × weekly hours, and annual pay = weekly pay × paid weeks.</p><p>Average monthly pay = annual pay ÷ 12. Multiplying weekly pay by four does not give the same annual average because twelve four-week periods cover only 48 weeks.</p><p>The schedule chart holds the unrounded hourly equivalent and paid weeks constant while varying weekly hours. It illustrates proportional pay; it does not promise that an employer will change a salary proportionally.</p></>}
      </section>
      <section className="space-y-3"><h3 className="text-lg font-semibold text-slate-900">Worked example</h3>
        {savings ? <><p>Start with £1,000, contribute £100 at each month-end and select a zero interest rate for five years. There are 60 deposits, so total deposits and the final balance are both £7,000.</p><p>To isolate compounding, set monthly deposits to zero and choose 5% AER. £1,000 becomes £1,050 after one year, or £1,102.50 after two years, before any tax or charges. Deposits made at the end of the final month do not earn interest in that month.</p></> : fromAnnual ? <><p>For an annual salary of £52,000, 40 hours a week and 52 paid weeks, annual hours are 2,080. Dividing £52,000 by 2,080 gives an hourly equivalent of £25.</p><p>At the same hourly equivalent, 20 hours a week for 52 paid weeks would illustrate £26,000 gross per year. That is a comparison scenario, not a revised salary agreement.</p></> : <><p>At £20 an hour, 35 hours a week and 50 paid weeks, weekly gross pay is £700. Annual gross pay is £35,000, and average monthly gross pay is £2,916.67.</p><p>At £12.50 an hour for 20 hours a week and 52 paid weeks, the annual equivalent is £13,000. This illustrates a part-time schedule, without assuming any particular tax outcome.</p></>}
      </section>
      <section className="space-y-3"><h3 className="text-lg font-semibold text-slate-900">{savings ? "Rate, deposit and account assumptions" : "Paid holiday, breaks and deductions"}</h3>
        <p>{savings ? "The model keeps the annual rate and monthly contribution constant and credits interest monthly. Real accounts may calculate interest daily, change rates, restrict deposits or withdrawals, or have time-limited bonuses. It does not deduct tax, charges or inflation. Select a whole number of years; currency selection only changes display formatting." : "Use paid weeks consistently. If your regular annual salary includes paid holiday, subtracting those holiday weeks changes what the hourly figure measures. For unpaid gaps, adjust the weeks assumption to match the pay you are modelling. Keep unpaid breaks and overtime assumptions consistent too."}</p>
        <p>{savings ? "Changing the rate is a scenario, not a prediction. AER already includes the effect of compounding over a year, but it does not automatically account for tax or all product conditions. Check the provider’s rate description before entering it." : "These are gross-pay equivalents, not a payslip forecast. They do not calculate Income Tax, employee National Insurance, student loans, pension deductions, overtime premiums, bonuses or holiday-pay entitlement. Weekly pay refers to one paid week; average monthly pay spreads annual earnings across twelve months."}</p>
      </section>
      <section className="space-y-3"><h3 className="text-lg font-semibold text-slate-900">References and next calculations</h3>
        <ul className="list-disc space-y-2 pl-6">{savings ? <><li><a className="text-primary underline" href="https://www.moneyhelper.org.uk/en/savings/how-to-save/interest-rates-explained">MoneyHelper: interest rates and compounding</a></li><li><a className="text-primary underline" href="https://www.henryduncansavingsbanksmuseum.com/museum-history/">Henry Duncan Savings Banks Museum: savings-bank history</a></li><li><Link className="text-primary underline" href="/calculators/compound-interest-calculator">Compound interest calculator</Link></li></> : <><li><a className="text-primary underline" href="https://www.gov.uk/government/publications/20-years-of-the-national-minimum-wage">Low Pay Commission: history of the National Minimum Wage</a></li><li><a className="text-primary underline" href="https://www.gov.uk/national-minimum-wage">GOV.UK: minimum-wage rules and official checks</a></li><li><Link className="text-primary underline" href="/calculators/income-tax-calculator">UK Income Tax Calculator for a separate take-home estimate</Link></li></>}</ul>
        <p className="text-sm">References checked on 30 November 2026. All examples are illustrations based on the stated assumptions.</p>
      </section>
    </article>
  );
}
