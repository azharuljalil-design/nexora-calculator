import { phaseFourGuides } from "@/calculators/phaseFourCalculators";
import { phaseThreeGuides } from "@/calculators/phaseThreeCalculators";
import { phaseTwoGuides } from "@/calculators/phaseTwoCalculators";
import Link from "next/link";
import { phaseOneGuides } from "@/calculators/phaseOneGuides";
import { findCalculatorBySlug } from "@/calculators/calculatorRegistry";

export function PhaseOneGuide({ slug }: { slug: string }) {
  const guide = phaseOneGuides[slug] ?? phaseTwoGuides[slug] ?? phaseThreeGuides[slug] ?? phaseFourGuides[slug];
  if (!guide) return null;
  const name = findCalculatorBySlug(slug)?.name ?? "Calculator";
  return <article data-phase-one-guide className="min-w-0 space-y-7 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-700 sm:p-8">
    <header><h2 className="text-xl font-bold text-slate-950">{name}: guide and worked example</h2><p className="mt-2 text-xs text-slate-500">Reviewed {phaseFourGuides[slug] ? "10 December 2026" : phaseThreeGuides[slug] ? "7 December 2026" : "30 November 2026"} · UK measurements and conventions are identified below.</p></header>
    <section><h3 className="text-lg font-semibold text-slate-900">{(phaseTwoGuides[slug] ?? phaseThreeGuides[slug] ?? phaseFourGuides[slug]) ? "History and context" : "Background and context"}</h3><p>{guide.background}</p></section>
    <section><h3 className="text-lg font-semibold text-slate-900">How the calculation works</h3><p>{guide.method}</p><p className="mt-3">Choose the relevant units and options, enter the labelled inputs, then select {slug === "scientific-calculator" ? "Equals" : "Calculate"}. Check the result against the assumptions below. After editing an input, calculate again to update the submitted result.</p></section>
    <section><h3 className="text-lg font-semibold text-slate-900">Terminology with examples</h3><div className="mt-3 overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label={`${name} terminology table`}><table className="w-full min-w-[640px] text-left"><caption className="sr-only">Terms, meanings and examples</caption><thead className="bg-slate-50"><tr>{["Term", "Meaning", "Example"].map(h => <th key={h} scope="col" className="p-3">{h}</th>)}</tr></thead><tbody>{guide.terms.map(([term, meaning, example]) => <tr key={term} className="border-t border-slate-200"><th scope="row" className="p-3 align-top font-semibold text-slate-900">{term}</th><td className="p-3 align-top">{meaning}</td><td className="p-3 align-top">{example}</td></tr>)}</tbody></table></div></section>
    <section><h3 className="text-lg font-semibold text-slate-900">Worked example</h3><p>{guide.example}</p></section>
    <section data-visual-policy><h3 className="text-lg font-semibold text-slate-900">Reading the result and visualisation</h3><p>{guide.visual}</p></section>
    <section className="rounded-xl bg-amber-50 p-4"><h3 className="font-semibold text-slate-900">Assumptions and limitations</h3><p>{guide.limits}</p></section>
    {slug === "salary-calculator" ? <p>For UK tax bands and employee NI, use the <Link className="text-primary underline" href="/calculators/income-tax-calculator">UK Income Tax Calculator</Link>.</p> : null}
    {slug === "sales-tax-calculator" ? <p>For UK price calculations, use the <Link className="text-primary underline" href="/calculators/vat-calculator">UK VAT Calculator</Link>.</p> : null}
    <section><h3 className="font-semibold text-slate-900">Sources and further reading</h3><ul className="list-disc space-y-1 pl-5">{guide.sources.map(([label,url]) => <li key={url}><a className="break-words text-primary underline" href={url} rel="noopener noreferrer" target="_blank">{label}</a></li>)}</ul></section>
  </article>;
}
