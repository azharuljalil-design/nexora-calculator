"use client";
import { annualProRataSalary, phaseThreeChart } from "@/calculators/phaseThreeCalculators";
import { energyEstimate, numericDataset, fractionResult } from "@/lib/phaseOneMath";
import { calculateCompoundInterestSummary } from "@/lib/financialMath";
import { formatCurrency } from "@/lib/format";
import type { CurrencyCode } from "@/lib/conversions";

export function PhaseOneCharts({ slug, values: v, result }: { slug: string; values: Record<string,string | number>; result: Record<string,unknown> }) {
  let heading = "", description = "", rows: { label: string; value: number; display: string }[] = [], maximum = 0;
  if (["bmr-calculator", "tdee-calculator", "calorie-calculator"].includes(slug)) {
    const estimate = energyEstimate(v);
    heading = "Activity assumption comparison"; description = "Estimated daily energy in kcal/day across activity scenarios. These are not prescribed calorie intakes.";
    rows = Object.entries(estimate.factors).map(([label,factor]) => ({ label: label.replace("veryActive", "Very active"), value: estimate.bmr * factor, display: `${Math.round(estimate.bmr * factor).toLocaleString("en-GB")} kcal/day` }));
  } else if (slug === "standard-deviation-calculator") {
    const nums = numericDataset(String(v.listOfNumbers)), low = Math.min(...nums), high = Math.max(...nums);
    heading = "Observation frequency"; description = "Counts in ten equal-width bins, or one bin when all observations are equal. Every entered observation is counted exactly once.";
    const bins = Array(high === low ? 1 : 10).fill(0), width = (high - low) / bins.length;
    if (high !== low && width === 0) return <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm">The numeric range is too small for a reliable frequency chart at browser precision. Use the numerical statistics result instead.</p>;
    nums.forEach(n => bins[high === low ? 0 : Math.min(9, Math.floor((n-low)/width))]++);
    const digits = high === low ? 4 : Math.min(17, Math.max(4, Math.ceil(Math.log10(Math.max(Math.abs(low),Math.abs(high))/width)) + 2));
    const edge = (n: number) => String(Number(n.toPrecision(digits)));
    rows = bins.map((count,i) => ({ label: high === low ? String(low) : `${edge(low+i*width)} to ${edge(low+(i+1)*width)}${i === 9 ? " (inclusive)" : " (upper excluded)"}`, value: count, display: `${count} observation${count === 1 ? "" : "s"}` }));
  } else if (slug === "gpa-calculator") {
    heading = "GPA on the selected four-point scale"; description = "A 0–4 grade-point scale, not a percentage mark or UK degree classification."; maximum = 4;
    const value = Number(result.gpa); rows = [{ label: "Credit-weighted GPA", value, display: `${value} / 4` }];
  } else if (slug === "fraction-calculator") {
    const value = fractionResult(String(v.fraction1),String(v.fraction2),String(v.operator)).decimalEquivalent;
    if (value < 0 || value > 1) return null;
    heading = "Share of one whole"; description = "The exact fraction is shown in the result. This bar illustrates its rounded decimal share of a single whole."; maximum = 1;
    rows = [{ label: String(result.simplifiedFraction), value, display: `${value} of 1 whole` }];
  } else if (slug === "grade-calculator") {
    const required = Number(result.requiredFinalExamGrade ?? result.requiredFinalGrade ?? result.requiredFinalScore);
    if (!Number.isFinite(required) || required < 0 || required > 100) return null;
    heading = "Weighted contribution to the target"; description = "Contributions in percentage points, on a common 0–100 overall mark scale."; maximum = 100;
    rows = [{ label: "Completed work", value: +v.currentGrade * +v.completedWeight/100, display: `${(+v.currentGrade * +v.completedWeight/100).toFixed(2)} points` }, { label: "Required final contribution", value: required * +v.finalExamWeight/100, display: `${(required * +v.finalExamWeight/100).toFixed(2)} points` }];
  } else if (["salary-calculator", "sales-tax-calculator"].includes(slug)) {
    const salary = slug === "salary-calculator", amount = Number(salary ? v.grossSalary : v.amount), tax = amount * Number(salary ? v.taxRate : v.taxRate)/100;
    const currency = (salary ? ({ UK: "GBP", USA: "USD", EU: "EUR" } as Record<string,string>)[String(v.country)] || "GBP" : v.currency || "USD") as CurrencyCode;
    heading = salary ? "Manual deduction breakdown" : "Price and sales tax"; description = salary ? "Your entered deduction rate splits gross pay into deductions and remaining pay. This is not UK payroll tax." : "Pre-tax price and manually entered US sales tax, using one currency.";
    rows = (salary ? [{label:"Remaining pay",value:amount-tax},{label:"Entered deductions",value:tax}] : [{label:"Pre-tax price",value:amount},{label:"Sales tax",value:tax}]).map(row => ({...row,display:formatCurrency(row.value,currency)})); maximum = salary ? amount : amount+tax;
  } else if (slug === "pro-rata-salary-calculator") {
    heading = "Full-time and part-time gross pay";
    description = "Both bars compare annual pay before deductions, in pounds.";
    rows = [
      { label: "Full-time annual pay", value: Number(v.fullTimeSalary) },
      { label: "Part-time annual pay", value: annualProRataSalary(v) }
    ].map(row => ({ ...row, display: formatCurrency(row.value, "GBP") }));
  } else if (slug === "compound-interest-calculator") {
    const years = +v.years, count = Math.min(20, Math.max(1, Math.ceil(years))), currency = (v.currency || "GBP") as CurrencyCode;
    heading = "Projected balance over time"; description = "Projected balances at equally spaced annual or multi-year checkpoints. Values use the same compounding and monthly contribution convention as the submitted result.";
    rows = Array.from({length:count+1},(_,i) => { const year = years*i/count; const summary = calculateCompoundInterestSummary({initialInvestment:+v.initialInvestment,monthlyContribution:+v.monthlyContribution,annualInterestRate:+v.annualInterestRate,years:year,compoundsPerYear:+v.compoundsPerYear}); const value = summary?.finalBalance ?? 0; return {label:`Year ${Number(year.toFixed(2))}`,value,display:formatCurrency(value,currency)}; });
  } else {
    const chart = phaseThreeChart(slug, v);
    if (!chart) return null;
    ({ heading, description, rows } = chart);
  }
  if (!rows.length || rows.some(r => !Number.isFinite(r.value))) return null;
  maximum = Math.max(maximum, ...rows.map(row => row.value), 1);
  return <section aria-label={heading} className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">{heading}</h3><p className="text-xs leading-6 text-slate-600">{description}</p><div role="img" aria-label={`${heading}. ${description} ${rows.map(r=>`${r.label}: ${r.display}`).join("; ")}`} className="space-y-3">{rows.map((row,i)=><div key={`${row.label}-${i}`}><div className="mb-1 flex flex-wrap justify-between gap-2 text-xs"><span>{row.label}</span><span className="font-semibold">{row.display}</span></div><div aria-hidden="true" className="h-3 overflow-hidden rounded bg-slate-100"><div className="h-full rounded bg-blue-600" style={{width:`${Math.max(0,row.value/maximum*100)}%`}} /></div></div>)}</div></section>;
}
