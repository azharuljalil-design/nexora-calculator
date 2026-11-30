import { phaseTwoMath } from "./phaseTwoMath";
import { phaseTwoGeometry } from "./phaseTwoGeometry";
import { phaseTwoConversions } from "./phaseTwoConversions";
import { phaseTwoPractical } from "./phaseTwoPractical";
import { MAX_EVERYDAY_AMOUNT } from "../lib/everydayMoney";
import { formatCurrency } from "../lib/format";
import type { CalculatorConfig, NumberInputConfig } from "@/types/calculatorTypes";
import type { PhaseOneGuideData } from "./phaseOneGuides";

function amount(name: string, label: string, min = 0, max = MAX_EVERYDAY_AMOUNT): NumberInputConfig {
  return { name, label, type: "number", required: true, inputMode: "decimal", min, max };
}

const comparisonUnits = {
  grams: { basis: 100, label: "100 g" },
  millilitres: { basis: 100, label: "100 ml" },
  items: { basis: 1, label: "item" }
} as const;

function packQuantity(name: string, label: string): NumberInputConfig {
  return {
    ...amount(name, label, 0.000001),
    helperText: "Enter the total quantity in the selected unit.",
    validate: (value, values) => values.unit === "items" && !Number.isInteger(Number(value))
      ? "Enter a whole number of items."
      : undefined
  };
}

const unitCurrency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4
});

export const phaseTwoAdditional = [...phaseTwoMath, ...phaseTwoGeometry, ...phaseTwoConversions, ...phaseTwoPractical];

export const phaseTwoCalculators: CalculatorConfig[] = [
  ...phaseTwoAdditional.map(({ config }) => config),
  {
    slug: "percentage-change-calculator",
    name: "Percentage Change Calculator",
    category: "Math Calculators",
    description: "Find the percentage increase or decrease between an original value and a new value.",
    inputs: [amount("original", "Original value", 0.000001), amount("updated", "New value")],
    calculate: ({ original, updated }) => {
      const start = Number(original);
      const end = Number(updated);
      const difference = end - start;
      const display = new Intl.NumberFormat("en-GB", { maximumSignificantDigits: 6 });
      return {
        change: display.format(difference / start * 100) + "%",
        difference: display.format(difference),
        direction: end > start ? "Increase" : end < start ? "Decrease" : "No change"
      };
    },
    resultLabels: { change: "Percentage change", difference: "Change in original units", direction: "Direction" },
    relatedSlugs: ["percentage-calculator", "discount-calculator", "standard-deviation-calculator"]
  },
  {
    slug: "discount-calculator",
    name: "Discount Calculator",
    category: "Daily Life Calculators",
    description: "Calculate the sale price and savings in pounds after a single percentage discount.",
    inputs: [
      { ...amount("price", "Original price (£)"), step: 0.01 },
      { ...amount("rate", "Discount (%)", 0, 100), step: 0.01 }
    ],
    calculate: ({ price, rate }) => {
      const originalPence = Math.round(Number(price) * 100);
      const basisPoints = BigInt(Math.round(Number(rate) * 100));
      const savingPence = Number((BigInt(originalPence) * basisPoints + BigInt(5_000)) / BigInt(10_000));
      return {
        salePrice: formatCurrency((originalPence - savingPence) / 100, "GBP"),
        saving: formatCurrency(savingPence / 100, "GBP"),
        originalPrice: formatCurrency(originalPence / 100, "GBP")
      };
    },
    resultLabels: { salePrice: "Sale price", saving: "You save", originalPrice: "Original price" },
    relatedSlugs: ["unit-price-calculator", "percentage-change-calculator", "percentage-calculator", "vat-calculator"]
  },
  {
    slug: "unit-price-calculator",
    name: "Unit Price Comparison Calculator",
    category: "Daily Life Calculators",
    description: "Compare two packs in pounds by price per 100 grams, per 100 millilitres or per item.",
    inputs: [
      {
        name: "unit",
        label: "Quantity unit for both packs",
        type: "select",
        defaultValue: "grams",
        required: true,
        options: [
          { value: "grams", label: "Grams (g)" },
          { value: "millilitres", label: "Millilitres (ml)" },
          { value: "items", label: "Number of items" }
        ]
      },
      { ...amount("priceA", "Pack A price (£)"), step: 0.01 },
      packQuantity("quantityA", "Pack A quantity"),
      { ...amount("priceB", "Pack B price (£)"), step: 0.01 },
      packQuantity("quantityB", "Pack B quantity")
    ],
    calculate: ({ unit, priceA, priceB, quantityA, quantityB }) => {
      const { basis, label } = comparisonUnits[unit as keyof typeof comparisonUnits];
      const a = Number(priceA) / Number(quantityA) * basis;
      const b = Number(priceB) / Number(quantityB) * basis;
      const equal = Math.abs(a - b) <= Math.max(a, b) * Number.EPSILON * 4;
      return {
        unitPriceA: unitCurrency.format(a) + " per " + label,
        unitPriceB: unitCurrency.format(b) + " per " + label,
        comparison: equal ? "Same unit price" : a < b ? "Pack A costs less per unit" : "Pack B costs less per unit"
      };
    },
    resultLabels: { unitPriceA: "Pack A unit price", unitPriceB: "Pack B unit price", comparison: "Comparison" },
    relatedSlugs: ["discount-calculator", "unit-converter", "percentage-calculator"]
  }
];

export const phaseTwoGuides: Record<string, PhaseOneGuideData> = {
  ...Object.fromEntries(phaseTwoAdditional.map(({ config, guide }) => [config.slug, guide])),
  "percentage-change-calculator": {
    background: "The percent sign developed from historical abbreviations for per hundred. Expressing changes per hundred lets people compare movements with different starting values.",
    method: "Subtract the original value from the new value. Divide the difference by the original value and multiply by 100.",
    example: "A value rises from 80 to 100. The difference is 20, and 20 ÷ 80 × 100 gives a 25% increase.",
    limits: "The original value must be positive and the new value must be non-negative. A zero baseline has no defined percentage change. Reversing a change uses a different baseline, so a rise of 25% reverses with a fall of 20%.",
    visual: "Read the percentage alongside the signed difference and direction. For rates already expressed as percentages, the raw difference is measured in percentage points.",
    terms: [
      ["Original value", "The baseline used in the denominator.", "80 in a change from 80 to 100."],
      ["Signed difference", "The new value minus the original value.", "75 − 100 = −25."],
      ["Percentage point", "The arithmetic difference between two percentages.", "From 5% to 6% is 1 percentage point and a 20% relative increase."]
    ],
    sources: [["University of St Andrews: history of fraction and percent notation", "https://mathshistory.st-andrews.ac.uk/Miller/mathsym/fractions/"], ["Open University: calculating percentage change", "https://www.open.edu/openlearn/mod/oucontent/view.php?id=87283&section=_unit2.5.2"]]
  },
  "discount-calculator": {
    background: "Merchant arithmetic used fractions of a price to calculate reductions and allowances. The modern percentage discount expresses the same reduction as a share per hundred.",
    method: "Multiply the original price by the discount percentage divided by 100. Round the saving to the nearest penny, with half pennies rounded up, and subtract it from the original price.",
    example: "A £60.00 item with 25% off saves £15.00 and costs £45.00.",
    limits: "This model applies one percentage and uses the entered price as the starting point. Check the retailer's rounding policy, delivery charges and any offer conditions separately.",
    visual: "Read the sale price and saving together. They add up to the original price shown.",
    terms: [
      ["Original price", "The amount before the discount.", "£60.00."],
      ["Discount rate", "The share of the original price removed.", "25% is one quarter."],
      ["Sale price", "The original price less the saving.", "£60.00 − £15.00 = £45.00."]
    ],
    sources: [["Open University: decreasing by a percentage", "https://www.open.edu/openlearn/science-maths-technology/mathematics-statistics/ratio-proportion-and-percentages/content-section-5.4"]]
  },
  "unit-price-calculator": {
    background: "The UK Price Marking Order 2004 established unit-pricing rules for many retail goods. In 2023 and 2024, the Competition and Markets Authority reviewed grocery unit pricing and how shoppers use it.",
    method: "Divide each pack price by its quantity. Multiply by 100 for grams or millilitres, or use the result directly for a per-item comparison.",
    example: "A £3.00 pack of 600 g costs £0.50 per 100 g. A £4.40 pack of 800 g costs £0.55 per 100 g, so Pack A costs less per unit.",
    limits: "Use the same quantity unit for both packs and compare equivalent products. Convert kilograms to grams or litres to millilitres before entering them. The result compares price alone and uses values before display rounding.",
    visual: "The two displayed prices use the same comparison unit. The verdict uses the unrounded values, so very close prices can look equal when displayed.",
    terms: [
      ["Pack price", "The total price for one pack.", "£3.00."],
      ["Pack quantity", "The total amount in that pack.", "600 g."],
      ["Unit price", "The cost of a stated common quantity.", "£0.50 per 100 g."]
    ],
    sources: [["Competition and Markets Authority: grocery unit-pricing review", "https://www.gov.uk/cma-cases/unit-pricing"], ["Competition and Markets Authority: unit pricing", "https://www.gov.uk/government/publications/unit-pricing-information-for-consumers/unit-pricing-information-for-consumers"]]
  }
};
