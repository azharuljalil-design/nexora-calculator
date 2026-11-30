import { calculateTipSummary, calculateVatSummary } from "@/lib/everydayMoney";
import { formatCurrency } from "@/lib/format";

type Props = { slug: string; values: Record<string, number | string> };

export function MoneyBreakdown({ slug, values }: Props) {
  const currency = values.currency === "EUR" ? "EUR" : values.currency === "USD" ? "USD" : "GBP";
  let base: number;
  let addition: number;
  let total: number;
  let baseLabel: string;
  let additionLabel: string;
  if (slug === "vat-calculator") {
    const rate = Number(values.vatRate === "custom" ? values.customVatRate : values.vatRate);
    const summary = calculateVatSummary(Number(values.amount), rate, values.mode === "remove" ? "remove" : "add");
    base = summary.netAmount;
    addition = summary.vatAmount;
    total = summary.grossAmount;
    baseLabel = "Net price";
    additionLabel = "VAT";
  } else if (slug === "tip-calculator") {
    const summary = calculateTipSummary(Number(values.billAmount), Number(values.tipPercentage), Number(values.numberOfPeople));
    base = summary.billAmount;
    addition = summary.tipAmount;
    total = summary.totalBill;
    baseLabel = "Original bill";
    additionLabel = "Tip";
  } else return null;

  const basePercent = total > 0 ? (base / total) * 100 : 0;
  const additionPercent = total > 0 ? (addition / total) * 100 : 0;
  const money = (value: number) => formatCurrency(value, currency);
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5" aria-label="Total cost breakdown">
      <h2 className="text-base font-semibold text-slate-900">How the total breaks down</h2>
      {total > 0 ? (
        <div className="flex h-8 overflow-hidden rounded-lg" role="img" aria-label={`${baseLabel}: ${money(base)}, ${basePercent.toFixed(1)}% of the total. ${additionLabel}: ${money(addition)}, ${additionPercent.toFixed(1)}% of the total.`}>
          <div className="bg-primary" style={{ width: `${basePercent}%` }} />
          <div className="bg-amber-500" style={{ width: `${additionPercent}%` }} />
        </div>
      ) : <p className="text-sm text-slate-600">The total is zero, so there are no amounts to plot.</p>}
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div><dt className="font-medium text-slate-600">{baseLabel} (indigo)</dt><dd className="mt-1 text-base font-semibold">{money(base)}</dd></div>
        <div><dt className="font-medium text-slate-600">{additionLabel} (amber)</dt><dd className="mt-1 text-base font-semibold">{money(addition)}</dd></div>
      </dl>
      <p className="text-base font-semibold text-slate-900">Total: {money(total)}</p>
      <p className="text-sm text-slate-600">Bar widths show each amount as a share of the total. An added rate of 20% of the base therefore represents about 16.7% of the total.</p>
      {slug === "tip-calculator" ? <p className="text-sm text-slate-600">Each share is rounded to the nearest penny. When splitting a bill, you may need to allocate a remaining penny or two so the payments match the total.</p> : null}
    </section>
  );
}
