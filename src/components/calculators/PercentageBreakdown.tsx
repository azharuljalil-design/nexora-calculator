type PercentageBreakdownProps = {
  number: number;
  percentage: number;
};

const format = (value: number) =>
  new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(value);

export function PercentageBreakdown({ number, percentage }: PercentageBreakdownProps) {
  if (!Number.isFinite(number) || !Number.isFinite(percentage) || number < 0 || percentage < 0 || percentage > 100) return null;

  const part = number * (percentage / 100);
  const remainder = number - part;

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5" aria-label="Percentage breakdown">
      <h2 className="text-base font-semibold text-slate-900">See the percentage</h2>
      <p className="text-base text-slate-600">{format(percentage)}% of {format(number)} is <strong className="text-slate-900">{format(part)}</strong>.</p>
      <div className="flex h-8 overflow-hidden rounded-lg bg-slate-200" role="img" aria-label={`${format(percentage)} per cent selected; ${format(100 - percentage)} per cent remaining. The bar represents proportions, not monetary amounts.`}>
        <div className="h-full bg-primary" style={{ width: `${percentage}%` }} />
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div><dt className="font-medium text-slate-600">Selected: {format(percentage)}%</dt><dd className="mt-1 text-base font-semibold">{format(part)}</dd></div>
        <div><dt className="font-medium text-slate-600">Remaining: {format(100 - percentage)}%</dt><dd className="mt-1 text-base font-semibold">{format(remainder)}</dd></div>
      </dl>
      <p className="text-sm text-slate-600">For a discount, subtract the selected amount from the original price. For a surcharge, add it. Values use the same units as your input.</p>
    </section>
  );
}
