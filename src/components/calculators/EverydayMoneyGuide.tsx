import Link from "next/link";

const vatTerms = [
  ["Net price", "The amount before VAT.", "A £100 net price at 20% VAT becomes £120 gross."],
  ["VAT rate", "The percentage applied to the net price.", "20% means £20 VAT for each £100 net."],
  ["VAT amount", "The tax component of a price.", "£120 gross minus £100 net leaves £20 VAT."],
  ["Gross price", "The total including VAT.", "£100 net + £20 VAT = £120 gross."],
  ["Zero-rated", "A taxable supply charged at a VAT rate of 0%.", "At 0%, £100 net remains £100 gross."],
  ["Exempt", "A different VAT classification from zero-rated.", "Entering 0% models no added tax, but does not determine whether a supply is exempt."]
];
const tipTerms = [
  ["Bill amount", "The amount on which you choose to calculate the extra tip.", "A £100 bill with a 10% extra tip adds £10."],
  ["Tip or gratuity", "An extra amount left for service.", "A 12.5% tip on £80 is £10."],
  ["Service charge", "An amount already included or added by the venue.", "If a bill already includes a service charge, check it before adding another tip."],
  ["Total bill", "Your entered bill amount plus the calculated extra tip.", "£80 plus £10 gives £90."],
  ["Equal split", "The total divided equally among the entered whole number of people.", "£90 split among three people is £30 each."],
  ["Rounding", "Displaying monetary amounts to two decimal places.", "£100 divided by three displays as £33.33 each, leaving one penny to allocate."]
];

export function EverydayMoneyGuide({ slug }: { slug: string }) {
  if (slug !== "vat-calculator" && slug !== "tip-calculator") return null;
  const vat = slug === "vat-calculator";
  const terms = vat ? vatTerms : tipTerms;
  return (
    <article className="space-y-8 text-base leading-7 text-slate-600" aria-labelledby={`${slug}-guide`}>
      <header className="space-y-3">
        <h2 id={`${slug}-guide`} className="text-2xl font-bold text-slate-950">{vat ? "UK VAT calculator guide: add VAT and remove VAT" : "UK tip calculator guide: tips, service charges and splitting bills"}</h2>
        <p>{vat ? "Use this VAT calculator to work out a VAT-inclusive price from a net price, or recover the net price from a total that already includes VAT. It calculates the figures using your selected rate; it does not choose the legal VAT treatment of a product or transaction." : "Use this tip calculator and bill splitter to choose an extra tip percentage, see the total cost and estimate an equal share for each person. The percentage is your choice; the default is an editable example, not a required tipping rate."}</p>
      </header>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">{vat ? "A short history of UK VAT" : "A recent milestone in tipping in Great Britain"}</h3>
        <p>{vat ? <>VAT began in the UK on 1 April 1973. The standard rate became 20% on 4 January 2011. The calculator offers the standard, reduced and zero rate presets, plus a custom rate for other illustrations. Historical dates do not determine the correct rate for a present transaction.</> : <>The Employment (Allocation of Tips) Act 2023 came fully into force on 1 October 2024. It introduced rules on fair allocation of qualifying tips controlled or received by employers in Great Britain. This customer calculator only adds and splits a chosen amount; it does not calculate how a business should distribute tips to workers.</>}</p>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Key terms with worked examples</h3>
        <p className="text-sm md:hidden">Scroll the table sideways to read the examples.</p>
        <div className="overflow-x-auto rounded-xl border border-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" role="region" aria-label="Terminology and examples" tabIndex={0}><table className="w-full min-w-[36rem] text-left text-sm leading-6">
          <caption className="sr-only">{vat ? "VAT" : "Tipping"} terms and examples</caption>
          <thead className="bg-slate-100 text-slate-900"><tr><th scope="col" className="p-4">Term</th><th scope="col" className="p-4">Meaning</th><th scope="col" className="p-4">Example</th></tr></thead>
          <tbody>{terms.map(([term, meaning, example]) => <tr key={term} className="border-t border-slate-200"><th scope="row" className="p-4 font-semibold text-slate-900">{term}</th><td className="p-4">{meaning}</td><td className="p-4">{example}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">{vat ? "The formulas: why removing 20% VAT is not subtracting 20%" : "The formulas: a tip and an equal split"}</h3>
        {vat ? <><p>To add VAT: VAT = net × rate ÷ 100, and gross = net + VAT. A £250 net quote at 20% has £50 VAT and a £300 total.</p><p>To remove VAT: net = gross ÷ (1 + rate ÷ 100), and VAT = gross − net. From a £120 total at 20%, the net is £100 and VAT is £20. Subtracting 20% of £120 would incorrectly give £96.</p><p>The chart compares the net and VAT components of the gross total. At a 20% VAT rate, tax is one sixth of the gross total: about 16.7%, rather than 20%.</p></> : <><p>Tip = bill × tip percentage ÷ 100. Total = bill + tip. Equal share = total ÷ number of people.</p><p>For a £120 bill, a 12.5% extra tip is £15. The total is £135, so three people pay £45 each. Choose zero if you do not want an extra tip.</p><p>For a £100 bill with no tip split three ways, the displayed share is £33.33. Two people could pay £33.33 and one £33.34 so the payments add up to £100.</p></>}
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">{vat ? "Choose the right UK VAT rate" : "Avoid adding a tip twice"}</h3>
        {vat ? <><p>GOV.UK lists a 20% standard rate, a 5% reduced rate and a 0% zero rate. Different goods and services can have different treatment. Exempt and zero-rated supplies are not interchangeable classifications, even when this simple arithmetic gives the same final price.</p><p>Use the Custom option if you need to illustrate a different rate. Selecting EUR only changes how the answer is displayed; it does not convert pounds into euros or select another country’s tax rules.</p></> : <><p>Check the receipt for an existing service charge before choosing an extra tip. If you want to tip only on the food-and-drink subtotal, enter that subtotal. If you enter the full amount including an existing charge, the extra tip is calculated on that full amount.</p><p>The calculator assumes an equal split. If guests ordered different amounts, have agreed different contributions, or need to exclude particular items, divide those amounts separately.</p></>}
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Assumptions and limits</h3>
        <p>{vat ? "The calculation applies a single selected VAT rate to the whole entered amount. Mixed-rate invoices need separate calculations for each category. It is a price breakdown, not a VAT return, registration check or input-tax recovery assessment. Invoice rounding can also differ from rounding a single overall total." : "The calculation uses the bill and tip percentage you enter and a whole number of people. It does not decide whether any existing service charge is compulsory, calculate tax on staff tips or allocate a tronc. Rounded shares may leave a small balance to settle."}</p>
        <p>Amounts are displayed to two decimal places. Select Calculate after editing the inputs to update the result and chart.</p>
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Official references and related tools</h3>
        <ul className="list-disc space-y-2 pl-6">{vat ? <><li><a className="text-primary underline" href="https://www.gov.uk/vat-rates">GOV.UK: current VAT rates and the 2011 rate change</a></li><li><a className="text-primary underline" href="https://www.gov.uk/hmrc-internal-manuals/business-income-manual/bim31501">HMRC: introduction of VAT in 1973</a></li><li><Link className="text-primary underline" href="/calculators/percentage-calculator">Percentage calculator</Link></li></> : <><li><a className="text-primary underline" href="https://www.gov.uk/government/publications/distributing-tips-fairly-statutory-code-of-practice/code-of-practice-on-fair-and-transparent-distribution-of-tips-html-version">GOV.UK: code of practice on fair distribution of tips</a></li><li><Link className="text-primary underline" href="/calculators/vat-calculator">VAT calculator</Link></li></>}</ul>
        <p className="text-sm">Official references checked on 30 November 2026. Check the linked guidance for later changes.</p>
      </section>
    </article>
  );
}
