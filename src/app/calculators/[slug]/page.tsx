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
import { CalculatorBreadcrumbJsonLd, CalculatorPageSections } from "@/components/calculators/CalculatorPageSections";
import { MortgageArticle } from "@/components/calculators/MortgageArticle";
import { LoanArticle } from "@/components/calculators/LoanArticle";
import { RetirementArticle } from "@/components/calculators/RetirementArticle";
import { PercentageGuide } from "@/components/calculators/PercentageGuide";
import { EverydayMoneyGuide } from "@/components/calculators/EverydayMoneyGuide";
import { PayAndSavingsGuide } from "@/components/calculators/PayAndSavingsGuide";

type CalculatorPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params
}: CalculatorPageProps) {
  const { slug } = await params;
  const calculator = findCalculatorBySlug(slug);
  const content = calculatorContentBySlug[slug];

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

export default async function CalculatorEnginePage({
  params
}: CalculatorPageProps) {
  const { slug } = await params;
  return (
    <div className="space-y-10">
      <CalculatorClient slug={slug} />
      <CalculatorBreadcrumbJsonLd slug={slug} />
      {slug === "percentage-calculator" ? <PercentageGuide /> : null}
      <EverydayMoneyGuide slug={slug} />
      <PayAndSavingsGuide slug={slug} />
      <PhaseOneGuide slug={slug} />
      {slug === "investment-calculator" ? <InvestmentArticle /> : null}
      {slug === "amortization-calculator" ? <AmortizationArticle /> : null}
      {slug === "compound-interest-calculator" ? <CompoundInterestArticle /> : slug === "income-tax-calculator" ? <IncomeTaxArticle /> : slug === "mortgage-calculator" ? <MortgageArticle /> : slug === "loan-calculator" ? <LoanArticle /> : slug === "retirement-calculator" ? <RetirementArticle /> : <CalculatorPageSections slug={slug} />}
    </div>
  );
}
