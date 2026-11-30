const terms = [
  ["Base value", "The starting amount to which the percentage applies.", "For 20% of £1,500, the base is £1,500."],
  ["Percentage", "A rate expressed for every hundred units.", "20% means 20 out of 100, equivalent to 0.20."],
  ["Percentage value", "The amount found by multiplying the base by the rate divided by 100.", "£1,500 × 20 ÷ 100 = £300."],
  ["Remainder", "The base amount after subtracting the selected percentage value.", "A 20% discount on £1,500 leaves £1,200 to pay."],
  ["Percentage increase", "A change measured relative to the original amount.", "A rise from £100 to £120 is (120 − 100) ÷ 100 × 100 = 20%."],
  ["Percentage points", "The arithmetic difference between two percentage rates.", "A rate rising from 10% to 15% increases by 5 percentage points; its relative increase is 50%."]
];

export function PercentageGuide() {
  return (
    <article className="space-y-8 text-base leading-7 text-slate-600" aria-labelledby="percentage-guide-title">
      <header className="space-y-3">
        <h2 id="percentage-guide-title" className="text-2xl font-bold text-slate-950">Understanding percentages: a practical UK guide</h2>
        <p>Use a percentage calculator to work out a sale discount, a bill surcharge or a proportion of a budget. Enter the original amount and the percentage to find the selected part. The arithmetic works with pounds, marks, quantities and other units.</p>
      </header>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Where the idea comes from</h3>
        <p>The expression “per cent” means “per hundred”. Percentages put different quantities on a shared scale of 100, making proportions easier to compare. For example, 15 out of 20 and 75 out of 100 both represent 75%.</p>
        <p>The same idea is useful when comparing shop offers or reading a household budget. Always identify what the whole represents: a percentage has meaning only in relation to its base.</p>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Percentage terminology with examples</h3>
        <p className="text-sm md:hidden">Scroll the table sideways to read the examples.</p>
        <div className="overflow-x-auto rounded-xl border border-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" role="region" aria-label="Terminology and examples" tabIndex={0}>
          <table className="w-full min-w-[36rem] text-left text-sm leading-6">
            <caption className="sr-only">Terms used in percentage calculations</caption>
            <thead className="bg-slate-100 text-slate-900"><tr><th scope="col" className="p-4">Term</th><th scope="col" className="p-4">Meaning</th><th scope="col" className="p-4">Example</th></tr></thead>
            <tbody>{terms.map(([term, meaning, example]) => <tr key={term} className="border-t border-slate-200"><th scope="row" className="p-4 font-semibold text-slate-900">{term}</th><td className="p-4">{meaning}</td><td className="p-4">{example}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Worked example: 20% of £1,500</h3>
        <ol className="list-decimal space-y-2 pl-6"><li>Enter 1500 as the number and 20 as the percentage.</li><li>Convert the rate to a decimal: 20 ÷ 100 = 0.20.</li><li>Multiply: £1,500 × 0.20 = £300.</li><li>If this is a discount, subtract £300 to get £1,200. If it is a surcharge, add £300 to get £1,800.</li></ol>
        <p>The chart shows the selected 20% and the remaining 80%. It uses the last successfully calculated inputs, so editing a field does not silently change the displayed calculation.</p>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Which percentage calculation do you need?</h3>
        <ul className="list-disc space-y-2 pl-6"><li><strong>Find a part:</strong> base × rate ÷ 100. This calculator performs this operation.</li><li><strong>Find what percentage one amount is of another:</strong> part ÷ whole × 100. For example, 30 out of 120 is 25%. The whole must be non-zero.</li><li><strong>Find percentage change:</strong> (new − original) ÷ original × 100. An original value of zero has no defined percentage change.</li><li><strong>Reverse a discount:</strong> sale price ÷ (1 − rate ÷ 100). An £80 price after a 20% discount came from £100. This reversal does not work for a 100% discount.</li></ul>
        <p>These additional formulas are explained here for reference; the input form above calculates a percentage of a number.</p>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Avoid common mistakes</h3>
        <p>Enter 20 for 20%, rather than 0.20. A 20% discount followed by a further 10% discount gives a combined reduction of 28%, because the second discount applies to the reduced price. A 20% fall followed by a 20% rise does not restore the starting value: £100 becomes £80 and then £96.</p>
        <p>This tool currently accepts a non-negative base and a rate from 0% to 100%. Its output is rounded to two decimal places; very small non-zero amounts can therefore display as zero. For UK VAT additions and VAT-inclusive price calculations, use the VAT calculator and check the applicable rate separately.</p>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Further learning</h3>
        <p><a className="font-medium text-primary underline underline-offset-4" href="https://www.open.edu/openlearn/science-maths-technology/mathematics-statistics/ratio-proportion-and-percentages/content-section-5.1">The Open University: what percentages mean</a></p>
      </section>
    </article>
  );
}
