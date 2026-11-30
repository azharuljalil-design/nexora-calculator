import { calculateGrossPay, calculatePayFromAnnual, projectSavings } from "@/lib/payAndSavings";
import { formatCurrency } from "@/lib/format";

type Props = { slug: string; values: Record<string, number | string> };

export function PayAndSavingsCharts({ slug, values }: Props) {
  if (slug === "savings-calculator") {
    const currency = values.currency === "EUR" ? "EUR" : values.currency === "USD" ? "USD" : "GBP";
    const projection = projectSavings(Number(values.startingSavings), Number(values.monthlyDeposit), Number(values.annualInterestRate), Number(values.years), values.rateType === "aer" ? "aer" : "nominal");
    const money = (amount: number) => formatCurrency(amount, currency);
    const max = Math.max(projection.finalBalance, 1);
    const points = (key: "balance" | "deposits") => projection.schedule.map((row) => `${70 + (row.year / Number(values.years)) * 500},${190 - (row[key] / max) * 160}`).join(" ");
    return (
      <section aria-label="Savings projection" className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Savings growth over time</h2>
        <svg viewBox="0 0 600 240" className="w-full" role="img" aria-labelledby="savings-plot-title savings-plot-desc">
          <title id="savings-plot-title">Savings balance and deposits by year</title>
          <desc id="savings-plot-desc">After {String(values.years)} years, the projected balance is {money(projection.finalBalance)}, including {money(projection.totalDeposits)} deposited and {money(projection.totalInterest)} interest. The solid indigo line shows the balance; the dashed grey line shows deposits. Exact annual values are in the table below.</desc>
          <line x1="70" y1="30" x2="70" y2="190" stroke="#94a3b8" />
          <line x1="70" y1="190" x2="570" y2="190" stroke="#94a3b8" />
          <text x="70" y="20" fill="#475569" fontSize="26">{new Intl.NumberFormat("en-GB", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(max)}</text>
          <text x="70" y="215" fill="#475569" fontSize="26">Year 0</text>
          <text x="570" y="215" textAnchor="end" fill="#475569" fontSize="26">Year {String(values.years)}</text>
          <polyline points={points("balance")} fill="none" stroke="#4f46e5" strokeWidth="3" />
          <polyline points={points("deposits")} fill="none" stroke="#64748b" strokeWidth="3" strokeDasharray="8 5" />
        </svg>
        <p className="text-sm text-slate-600">Solid indigo: projected balance. Dashed grey: total deposits. The difference is estimated interest before any tax or charges.</p>
        <details className="rounded-xl border border-slate-200 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Annual savings breakdown</summary>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-right text-sm tabular-nums">
            <caption className="sr-only">Annual deposits, estimated interest and projected balance</caption>
            <thead><tr><th scope="col" className="p-2 text-left">Year</th><th scope="col" className="p-2">Deposits</th><th scope="col" className="p-2">Interest</th><th scope="col" className="p-2">Balance</th></tr></thead>
            <tbody>{projection.schedule.map((row) => <tr key={row.year} className="border-t border-slate-200"><th scope="row" className="p-2 text-left">{row.year}</th><td className="p-2">{money(row.deposits)}</td><td className="p-2">{money(row.interest)}</td><td className="p-2">{money(row.balance)}</td></tr>)}</tbody>
          </table></div>
        </details>
        <p className="text-sm text-slate-600">Deposits are added at the end of each month. This illustration assumes a constant rate and does not represent a guaranteed account return.</p>
      </section>
    );
  }
  if (slug !== "salary-to-hourly-calculator" && slug !== "hourly-to-salary-calculator") return null;
  const hours = Number(values.hoursPerWeek);
  const weeks = Number(values.weeksPerYear);
  const pay = slug === "salary-to-hourly-calculator" ? calculatePayFromAnnual(Number(values.annualSalary), hours, weeks) : calculateGrossPay(Number(values.hourlyRate), hours, weeks);
  const scenarios = Array.from(new Set([20, 30, 37.5, 40, hours])).sort((a, b) => a - b).map((weeklyHours) => ({ weeklyHours, annual: calculateGrossPay(pay.hourlyRate, weeklyHours, weeks).annualSalary }));
  const max = Math.max(...scenarios.map((row) => row.annual), 1);
  return (
    <section aria-label="Pay schedule comparison" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold text-slate-900">Compare weekly hours</h2>
      <p className="text-sm text-slate-600">Illustrative annual gross pay at the same {formatCurrency(pay.hourlyRate, "GBP")} hourly equivalent and {weeks} paid weeks per year. Changing hours assumes pay scales at this rate; an actual salary contract may differ.</p>
      <div role="img" aria-label={`Annual gross pay comparisons at the same unrounded hourly rate: ${scenarios.map((row) => `${row.weeklyHours} hours a week gives ${formatCurrency(row.annual, "GBP")}`).join("; ")}.`} className="space-y-3">
        {scenarios.map((row) => <div key={row.weeklyHours} className="space-y-1">
          <p className="flex flex-wrap justify-between gap-x-2 text-sm"><span>{row.weeklyHours} hours/week{row.weeklyHours === hours ? " (your input)" : ""}</span><strong>{formatCurrency(row.annual, "GBP")}</strong></p>
          <div className="h-3 overflow-hidden rounded bg-slate-100"><div className="h-full rounded bg-primary" style={{ width: `${(row.annual / max) * 100}%` }} /></div>
        </div>)}
      </div>
      <p className="text-sm text-slate-600">Amounts are before Income Tax, National Insurance, pension contributions and other deductions. Monthly pay is an annual average, not four weekly payments.</p>
    </section>
  );
}
