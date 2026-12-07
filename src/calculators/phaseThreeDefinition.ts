import type { CalculatorInputConfig } from "@/types/calculatorTypes";
import { formatCurrency } from "../lib/format";
import { definition, numberInput, type Values } from "./phaseTwoDefinition";

export type Reference = [string, string];
export const financial = "Financial Calculators";
export const dailyLife = "Daily Life Calculators";
export const dateTime = "Date and Time Calculators";
export const maths = "Math Calculators";
export const conversions = "Conversion Calculators";

export const gbp = (amount: number) => formatCurrency(amount, "GBP");
export const decimal = (amount: number) => Number(amount.toFixed(4)).toString();
export const unit = (amount: number, label: string) => decimal(amount) + " " + label;
export const percent = (amount: number) => decimal(amount) + "%";
export const amount = (key: string, label: string) => numberInput(key, label);
export const positive = (key: string, label: string) => numberInput(key, label, 0.000001);
export const whole = (key: string, label: string, min = 0, max = 10000) => numberInput(key, label, min, max, 1);

export function choice(name: string, label: string, options: Record<string, string>): CalculatorInputConfig {
  return {
    name, label, type: "select", required: true,
    defaultValue: Object.keys(options)[0],
    options: Object.entries(options).map(([value, label]) => ({ value, label }))
  };
}

export type CalculatorChart = {
  heading: string;
  description: string;
  rows: { label: string; value: number; display: string }[];
};

type CalculatorDetails = {
  slug: string;
  name: string;
  category: string;
  description: string;
  inputs: CalculatorInputConfig[];
  solve: (values: Values) => string | number;
  label: string;
  history: string;
  method: string;
  terms: [string, string, string][];
  sample: Values;
  expected: string;
  example: string;
  limits: string;
  sources: Reference[];
  related: string[];
  chart?: (values: Values) => CalculatorChart;
  chartGuide?: string;
};

export function phaseThreeEntry(details: CalculatorDetails) {
  const exampleValues = Object.fromEntries(Object.entries(details.sample).map(([key, value]) => [key, String(value)]));
  const entry = definition(
    details.slug, details.name, details.category, details.description, details.inputs,
    details.solve, details.label, details.history, details.method, details.terms,
    { values: exampleValues, expected: details.expected, text: details.example },
    details.limits, details.sources, details.related
  );
  entry.guide.visual = details.chartGuide ?? "Read the labelled result in its stated unit. The worked example shows how the inputs produce the value.";
  return { ...entry, chart: details.chart };
}
