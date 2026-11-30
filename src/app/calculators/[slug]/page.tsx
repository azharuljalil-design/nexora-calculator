import { PhaseOneGuide } from "@/components/calculators/PhaseOneGuide";
import { CompoundInterestArticle } from "@/components/calculators/CompoundInterestArticle";
import { IncomeTaxArticle } from "@/components/calculators/IncomeTaxArticle";
import { InvestmentArticle } from "@/components/calculators/InvestmentArticle";
import { AmortizationArticle } from "@/components/calculators/AmortizationArticle";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { findCalculatorBySlug } from "@/calculators/calculatorRegistry";
import { CalculatorClient } from "@/components/calculators/CalculatorClient";
import { calculatorContentBySlug } from "@/calculators/calculatorContent";
import { CalculatorPageSections } from "@/components/calculators/CalculatorPageSections";
import { MortgageArticle } from "@/components/calculators/MortgageArticle";
import { LoanArticle } from "@/components/calculators/LoanArticle";
import { RetirementArticle } from "@/components/calculators/RetirementArticle";
import { PercentageGuide } from "@/components/calculators/PercentageGuide";
import { EverydayMoneyGuide } from "@/components/calculators/EverydayMoneyGuide";
import { PayAndSavingsGuide } from "@/components/calculators/PayAndSavingsGuide";

type CalculatorPageProps = {
  params: {
    slug: string;
  };
};

export function generateMetadata({
  params
}: CalculatorPageProps): Metadata {
  const calculator = findCalculatorBySlug(params.slug);
  const content = calculatorContentBySlug[params.slug];

  if (!calculator) {
    return createPageMetadata({ title: "Calculator not found" });
  }

  const metadata = createPageMetadata({
    title: content?.metaTitle ?? calculator.name,
    path: `/calculators/${calculator.slug}`,
    description: content?.metaDescription ?? calculator.description
  });

  if (calculator.slug === "currency-converter") {
    return {
      ...metadata,
      robots: {
        index: false,
        follow: true
      }
    };
  }

  return metadata;
}

export default function CalculatorEnginePage({
  params
}: CalculatorPageProps) {
  return (
    <div className="space-y-10">
      <CalculatorClient slug={params.slug} />
      {params.slug === "percentage-calculator" ? <PercentageGuide /> : null}
      <EverydayMoneyGuide slug={params.slug} />
      <PayAndSavingsGuide slug={params.slug} />
      <PhaseOneGuide slug={params.slug} />
      {params.slug === "investment-calculator" ? <InvestmentArticle /> : null}
      {params.slug === "amortization-calculator" ? <AmortizationArticle /> : null}
      {params.slug === "compound-interest-calculator" ? <CompoundInterestArticle /> : params.slug === "income-tax-calculator" ? <IncomeTaxArticle /> : params.slug === "mortgage-calculator" ? <MortgageArticle /> : params.slug === "loan-calculator" ? <LoanArticle /> : params.slug === "retirement-calculator" ? <RetirementArticle /> : <CalculatorPageSections slug={params.slug} />}
    </div>
  );
}
