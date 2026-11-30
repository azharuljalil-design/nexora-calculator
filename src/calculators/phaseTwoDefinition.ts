import type { CalculatorConfig, CalculatorInputConfig, NumberInputConfig } from "@/types/calculatorTypes";
import type { PhaseOneGuideData } from "./phaseOneGuides";

export type Values = Record<string, number | string>;
type Term = PhaseOneGuideData["terms"][number];
type Example = { values: Record<string, string>; expected: string; text: string };
type Definition = {
  config: CalculatorConfig;
  guide: PhaseOneGuideData;
  example: Example;
};

export const sources = {
  statistics: ["OpenStax: measures of centre", "https://openstax.org/books/introductory-statistics/pages/2-5-measures-of-the-center-of-the-data"],
  maths: ["OpenStax: contemporary mathematics", "https://openstax.org/books/contemporary-mathematics/pages/1-introduction"],
  geometry: ["OpenStax: properties of rectangles, triangles, and circles", "https://openstax.org/books/prealgebra-2e/pages/9-3-use-properties-of-angles-triangles-and-the-pythagorean-theorem"],
  quadratic: ["University of St Andrews: history of quadratic equations", "https://mathshistory.st-andrews.ac.uk/HistTopics/Quadratic_etc_equations/"],
  si: ["BIPM: first SI brochure and history", "https://www.bipm.org/en/si-brochure-1"],
  conversions: ["NIST: unit conversion factors", "https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8"],
  imperial: ["UK legislation: Units of Measurement Regulations 1995", "https://www.legislation.gov.uk/uksi/1995/1804/made"],
  binary: ["NIST: binary prefixes", "https://pml.nist.gov/cuu/Units/binary.html"]
} satisfies Record<string, [string, string]>;

export function numberInput(name: string, label: string, min = 0, max = 1e9, step?: number): NumberInputConfig {
  return {
    name, label, type: "number", required: true, min, max, step, inputMode: step === 1 ? "numeric" : "decimal",
    validate: step === 1 ? raw => Number.isInteger(Number(raw)) ? undefined : "Enter a whole number." : undefined
  };
}

export function positive(name: string, label: string) {
  return numberInput(name, label, 0.000001);
}

export function formatResult(value: number) {
  if (!Number.isFinite(value)) throw new RangeError("The result is outside the supported range.");
  return Number(value.toPrecision(12)).toString();
}

export function definition(
  slug: string, name: string, category: string, description: string,
  inputs: CalculatorInputConfig[], solve: (values: Values) => string | number,
  label: string, history: string, method: string, terms: Term[], example: Example, limits: string,
  references: PhaseOneGuideData["sources"], relatedSlugs: string[]
): Definition {
  return {
    config: {
      slug, name, category, description, inputs, relatedSlugs,
      calculate: values => {
        const result = solve(values);
        return { result: typeof result === "number" ? formatResult(result) : result };
      },
      resultLabels: { result: label }
    },
    guide: {
      background: history, method, terms, example: example.text, limits, sources: references,
      visual: "Check the result label and its units. The worked example shows how the inputs produce the displayed value."
    },
    example
  };
}
