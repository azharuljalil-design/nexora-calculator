import { readFileSync } from "node:fs";
import { phaseThreeAdditional, phaseThreeDefinitions } from "../src/calculators/phaseThreeCalculators";
import { phaseTwoAdditional, phaseTwoCalculators } from "../src/calculators/phaseTwoCalculators";
import { parseValues, validateAll } from "../src/lib/calculatorEngine/calculatorEngine";
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calculateTipSummary, calculateVatSummary, MAX_EVERYDAY_AMOUNT } from "../src/lib/everydayMoney";

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) <= Math.max(1e-9, Math.abs(expected) * 1e-12), `${actual} should be close to ${expected}`);
}

test("VAT extraction uses the gross divisor, not a discount on the gross", () => {
  const result = calculateVatSummary(120, 20, "remove");
  close(result.netAmount, 100);
  close(result.vatAmount, 20);
  close(result.grossAmount, 120);
  close(result.vatAmount / result.grossAmount, 1 / 6);
});

test("VAT add and remove reconcile at standard, reduced, zero and custom rates", () => {
  for (const rate of [0, 5, 12.5, 20, 100]) {
    for (const net of [0, 0.01, 19.99, 480]) {
      const added = calculateVatSummary(net, rate, "add");
      const removed = calculateVatSummary(added.grossAmount, rate, "remove");
      close(removed.netAmount, net);
      close(added.netAmount + added.vatAmount, added.grossAmount);
      close(removed.netAmount + removed.vatAmount, removed.grossAmount);
    }
  }
});

test("VAT accepts maximum supported amount and rejects invalid numeric inputs", () => {
  assert.ok(Number.isFinite(calculateVatSummary(MAX_EVERYDAY_AMOUNT, 100, "add").grossAmount));
  for (const amount of [-1, NaN, Infinity, MAX_EVERYDAY_AMOUNT + 1]) {
    assert.throws(() => calculateVatSummary(amount, 20, "add"), RangeError);
  }
  for (const rate of [-1, NaN, Infinity, 101]) {
    assert.throws(() => calculateVatSummary(100, rate, "add"), RangeError);
  }
});

test("VAT fixes rounding at half-penny boundaries and reconciles the displayed amounts", () => {
  assert.deepEqual(calculateVatSummary(0.09, 20, "remove"), {
    netAmount: 0.07, vatAmount: 0.02, grossAmount: 0.09
  });
  assert.deepEqual(calculateVatSummary(0.03, 100, "remove"), {
    netAmount: 0.01, vatAmount: 0.02, grossAmount: 0.03
  });
  assert.deepEqual(calculateVatSummary(0.025 + 0.025, 10, "add"), {
    netAmount: 0.05, vatAmount: 0.01, grossAmount: 0.06
  });
});

test("tip and equal split preserve the full value until display rounding", () => {
  const result = calculateTipSummary(120, 12.5, 3);
  close(result.tipAmount, 15);
  close(result.totalBill, 135);
  close(result.amountPerPerson, 45);
  const thirds = calculateTipSummary(100, 0, 3);
  close(thirds.amountPerPerson * 3, 100);
  assert.equal(thirds.amountPerPerson.toFixed(2), "33.33");
});

test("tips support zero bills and zero tips but reject fractional or invalid guests", () => {
  assert.deepEqual(calculateTipSummary(0, 15, 2), { billAmount: 0, tipAmount: 0, totalBill: 0, amountPerPerson: 0 });
  assert.equal(calculateTipSummary(80, 0, 1).totalBill, 80);
  for (const people of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => calculateTipSummary(80, 15, people), RangeError);
  }
  assert.throws(() => calculateTipSummary(-1, 10, 2), RangeError);
  assert.throws(() => calculateTipSummary(10, 101, 2), RangeError);
});

test("percentage change reports signed movements and rejects a zero baseline", () => {
  const calculator = phaseTwoCalculators.find(({ slug }) => slug === "percentage-change-calculator")!;
  assert.equal(calculator.calculate({ original: 100, updated: 75 }).change, "-25%");
  assert.equal(calculator.calculate({ original: 100, updated: 0 }).change, "-100%");
  assert.equal(calculator.calculate({ original: 100, updated: 100 }).direction, "No change");
  assert.ok(validateAll(calculator, { original: "0", updated: "100" }).original);
});

test("discount reconciles original price, half-penny saving and sale price", () => {
  const calculator = phaseTwoCalculators.find(({ slug }) => slug === "discount-calculator")!;
  assert.deepEqual(calculator.calculate({ price: 0.01, rate: 50 }), {
    originalPrice: "£0.01", salePrice: "£0.00", saving: "£0.01"
  });
  assert.equal(calculator.calculate({ price: 60, rate: 100 }).salePrice, "£0.00");
  assert.ok(validateAll(calculator, { price: "60", rate: "101" }).rate);
});

test("unit prices compare equivalent packs and reject invalid quantities", () => {
  const calculator = phaseTwoCalculators.find(({ slug }) => slug === "unit-price-calculator")!;
  const values = { unit: "millilitres", priceA: "3", quantityA: "600", priceB: "4", quantityB: "800" };
  assert.deepEqual(validateAll(calculator, values), {});
  assert.deepEqual(calculator.calculate(parseValues(calculator, values)), {
    unitPriceA: "£0.50 per 100 ml", unitPriceB: "£0.50 per 100 ml", comparison: "Same unit price"
  });
  assert.ok(validateAll(calculator, { ...values, quantityA: "0" }).quantityA);
  assert.ok(validateAll(calculator, { ...values, unit: "items", quantityA: "2.5" }).quantityA);
});

test("all 47 additional calculators validate and reproduce their documented examples", () => {
  assert.equal(phaseTwoAdditional.length, 47);
  assert.equal(new Set(phaseTwoCalculators.map(({ slug }) => slug)).size, 50);
  for (const { config, guide, example } of phaseTwoAdditional) {
    assert.deepEqual(validateAll(config, example.values), {}, config.slug);
    assert.equal(config.calculate(parseValues(config, example.values)).result, example.expected, config.slug);
    assert.ok(guide.background && guide.method && guide.limits && guide.terms.length >= 3 && guide.sources.length > 0, config.slug);
    for (const [, url] of guide.sources) assert.equal(new URL(url).protocol, "https:");
    const required = config.inputs.find(input => input.required)!;
    assert.ok(validateAll(config, { ...example.values, [required.name]: "" })[required.name], config.slug);
  }
});

test("new calculation models handle ties, no real roots, absolute zero and exact large integers", () => {
  const calculate = (slug: string) => phaseTwoCalculators.find(config => config.slug === slug)!.calculate;
  assert.equal(calculate("mode-calculator")({ data: "1,1,4,4" }).result, "1, 4");
  assert.throws(() => calculate("mean-calculator")({ data: "1,not-a-number,3" }), RangeError);
  assert.equal(calculate("quadratic-equation-calculator")({ a: 1, b: 0, c: 1 }).result, "No real roots");
  assert.equal(calculate("least-common-multiple-calculator")({ a: 999999999, b: 1000000000 }).result, "999999999000000000");
  assert.equal(calculate("temperature-converter")({ amount: -459.67, from: "f", to: "k" }).result, "0 K");
  const temperature = phaseTwoCalculators.find(config => config.slug === "temperature-converter")!;
  assert.ok(validateAll(temperature, { amount: "-1", from: "k", to: "f" }).amount);
});

test("Phase 3 calculators reproduce their guides and reject inconsistent inputs", () => {
  assert.equal(phaseThreeAdditional.length, 47);
  assert.equal(new Set(phaseThreeDefinitions.map(({ config }) => config.slug)).size, 50);
  const sitemap = readFileSync("public/sitemap.xml", "utf8");
  for (const { config, example, guide } of phaseThreeDefinitions) {
    assert.deepEqual(validateAll(config, example.values), {}, config.slug);
    assert.equal(config.calculate(parseValues(config, example.values)).result, example.expected, config.slug);
    assert.ok(guide.background && guide.method && guide.limits && guide.terms.length >= 3 && guide.sources.length, config.slug);
    assert.ok(sitemap.includes("<loc>https://nexoracalculator.com/calculators/" + config.slug + "</loc>"), config.slug);
    const input = config.inputs.find(item => item.required)!;
    assert.ok(validateAll(config, { ...example.values, [input.name]: "" })[input.name], config.slug);
  }

  const [salary, gas, ev] = phaseThreeDefinitions;
  assert.ok(validateAll(salary.config, { ...salary.example.values, partTimeHours: "38" }).partTimeHours);
  assert.ok(validateAll(gas.config, { ...gas.example.values, current: "999" }).current);
  assert.ok(validateAll(ev.config, { ...ev.example.values, targetCharge: "19" }).targetCharge);
  assert.equal(gas.config.calculate({ unit: "imperial", previous: 20, current: 21, calorificValue: 39.5 }).result, "31.75 kWh");
  assert.equal(gas.config.calculate({ unit: "cubicFeet", previous: 2000, current: 2100, calorificValue: 39.5 }).result, "31.75 kWh");
  assert.equal(ev.config.calculate({ capacity: 60, startCharge: 80, targetCharge: 80, efficiency: 90, unitRate: 30 }).result, "£0.00");
});

test("Phase 3 property taxes handle first-buyer caps, surcharges and bracket boundaries", () => {
  const calculate = (slug: string, values: Record<string, string | number>) =>
    phaseThreeAdditional.find(({ config }) => config.slug === slug)!.config.calculate(values).result;

  assert.equal(calculate("scottish-lbtt-calculator", { price: 175000, buyer: "first" }), "£0.00");
  assert.equal(calculate("scottish-lbtt-calculator", { price: 200000, buyer: "additional" }), "£17,100.00");
  assert.equal(calculate("scottish-lbtt-calculator", { price: 40000, buyer: "additional" }), "£3,200.00");
  assert.equal(calculate("stamp-duty-calculator", { price: 500000, buyer: "first", residence: "no" }), "£10,000.00");
  assert.equal(calculate("stamp-duty-calculator", { price: 500001, buyer: "first", residence: "no" }), "£15,000.00");
  assert.equal(calculate("stamp-duty-calculator", { price: 250000, buyer: "additional", residence: "yes" }), "£20,000.00");
  assert.equal(calculate("welsh-land-transaction-tax-calculator", { price: 225000, rate: "main" }), "£0.00");
  assert.equal(calculate("welsh-land-transaction-tax-calculator", { price: 250000, rate: "higher" }), "£14,950.00");
});

test("Phase 3 calculators handle PAYE thresholds, week-year boundaries and invalid dates", () => {
  const calculator = (slug: string) => phaseThreeAdditional.find(({config}) => config.slug === slug)!.config;
  const loan = calculator("student-loan-repayment-calculator");
  assert.equal(loan.calculate({ income: 33795, plan: "plan4", postgraduate: "no" }).result, "£0.00");
  assert.equal(loan.calculate({ income: 35000, plan: "plan5", postgraduate: "yes" }).result, "£1,740.00");
  const days = calculator("working-days-calculator");
  assert.ok(validateAll(days, { start: "2026-02-30", end: "2026-03-03" }).start);
  assert.ok(validateAll(days, { start: "2026-12-13", end: "2026-12-10" }).end);
  assert.equal(days.calculate({ start: "2026-12-12", end: "2026-12-13" }).result, "0 weekdays");
  const week = calculator("iso-week-number-calculator");
  assert.equal(week.calculate({ date: "2025-12-29" }).result, "2026-W01");
  const reverse = calculator("reverse-percentage-calculator");
  assert.ok(validateAll(reverse, { final: "0", direction: "decrease", rate: "100" }).rate);
});

