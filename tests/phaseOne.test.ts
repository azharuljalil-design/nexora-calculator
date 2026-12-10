import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calendarAge, calendarDate, shiftCalendar, isoDate, fractionResult, datasetStats, durationMinutes, energyEstimate, circumferenceFat } from "../src/lib/phaseOneMath";
import { evaluateExpression } from "../src/lib/mathExpression";
import type { CalculatorConfig } from "../src/types/calculatorTypes";
import * as path from "node:path";
function findCalculatorBySlug(slug: string): CalculatorConfig | undefined {
 const resolver = require("node:module");
 const original = resolver._resolveFilename;
 resolver._resolveFilename = function(request: string, ...args: unknown[]) { return original.call(this,request.startsWith("@/") ? path.join(__dirname,"..",request.replace("@/","src/")) : request,...args); };
 try { return require("../src/calculators/calculatorRegistry").findCalculatorBySlug(slug); } finally { resolver._resolveFilename=original; }
}
import { validateAll, getInitialValues, parseValues } from "../src/lib/calculatorEngine/calculatorEngine";
import { phaseOneGuides } from "../src/calculators/phaseOneGuides";
import { readFileSync } from "node:fs";
import { phaseFourDefinitions } from "../src/calculators/phaseFourCalculators";
import { phaseThreeDefinitions } from "../src/calculators/phaseThreeCalculators";

test("calendar arithmetic clamps month ends and preserves elapsed-day counts", () => {
  assert.equal(isoDate(shiftCalendar(calendarDate("2026-01-31"),1,"months")),"2026-02-28");
  assert.equal(isoDate(shiftCalendar(calendarDate("2024-02-29"),1,"years")),"2025-02-28");
  assert.deepEqual(calendarAge("2026-01-31","2026-03-01"),{years:0,months:1,days:1,totalMonths:1,totalWeeks:4,totalDays:29});
  assert.throws(()=>calendarDate("2026-02-30"));
  assert.throws(()=>calendarAge("2026-03-01","2026-01-01"));
  assert.equal(durationMinutes("2026-03-29T00:00","2026-03-29T03:00","wall"),180);
});
test("signed fractions preserve exact integers and reject zero division", () => {
  assert.equal(fractionResult("3/4","1/8","+").simplifiedFraction,"7/8");
  assert.equal(fractionResult("1/-2","1/4","+").simplifiedFraction,"-1/4");
  assert.equal(fractionResult("9007199254740993/1","1/1","+").simplifiedFraction,"9007199254740994/1");
  assert.throws(()=>fractionResult("1/0","1/2","+"));
  assert.throws(()=>fractionResult("1/2","0/3","/"));
});
test("statistics distinguish sample/population and never discard bad observations", () => {
  assert.deepEqual(datasetStats("2,4,4,4,5,5,7,9","population"),{mean:5,variance:4,standardDeviation:2});
  assert.equal(datasetStats("2,4,4,4,5,5,7,9","sample").variance,4.571429);
  assert.throws(()=>datasetStats("2, bad, 4","population"));
  assert.throws(()=>datasetStats("1","sample"));
  assert.equal(datasetStats("1","population").standardDeviation,0);
});

test("standard deviation preserves small differences between large observations", () => {
  const list = "10000000000000000,10000000000000002,10000000000000004";
  assert.deepEqual(datasetStats(list, "population"), {
    mean: 10000000000000002, variance: 2.666667, standardDeviation: 1.632993
  });
  assert.equal(datasetStats(list, "sample").variance, 4);
  assert.equal(datasetStats("10000000000000000,1,-10000000000000000", "population").mean, 0.333333);
});
test("scientific precedence handles signed powers and invalid real domains", () => {
  for (const [expression, expected] of [["2^-2",.25],["-2^2",-4],["(-2)^2",4],["2^3^2",512],["2*-3",-6],["sin(pi/2)",1],["log(100)",2],["1e3+2",1002]] as const) assert.equal(evaluateExpression(expression),expected);
  for (const expression of ["1/0","sqrt(-1)","2(3)","1..2","sin 2","("]) assert.throws(()=>evaluateExpression(expression));
});
test("adult energy and tape models reject unusable inputs", () => {
  assert.equal(energyEstimate({age:30,sex:"male",heightCm:180,weightKg:80,activityLevel:"moderate"}).tdee,2759);
  assert.throws(()=>energyEstimate({age:12,sex:"male",heightCm:180,weightKg:80}));
  assert.equal(circumferenceFat({sex:"male",heightCm:180,waistCm:90,neckCm:40}),18.4);
  assert.throws(()=>circumferenceFat({sex:"male",heightCm:180,waistCm:30,neckCm:40}));
});

test("scientific calculations reject undefined intermediate values", () => {
  for (const expression of ["1/(1/0)", "sqrt(-1)^0", "(1e308*10)^0", "tan(pi/2)", "tan(-3*pi/2)", "tan(11*pi/2)"]) {
    assert.throws(() => evaluateExpression(expression), expression);
  }
  assert.ok(Math.abs(evaluateExpression("tan(pi/4)") - 1) < 1e-12);
  assert.ok(Number.isFinite(evaluateExpression("tan(pi/2-0.000001)")));
});
test("all 28 guides include methods, examples, limitations and source links", () => {
  assert.equal(Object.keys(phaseOneGuides).length,28);
  for (const [slug,guide] of Object.entries(phaseOneGuides)) {
    assert.ok(findCalculatorBySlug(slug));
    assert.ok(guide.terms.length>=3 && guide.sources.length>0);
    for (const [,url] of guide.sources) assert.equal(new URL(url).protocol,"https:");
  }
});
test("registry validation enforces adult age, total grading weights and dynamic units", () => {
  for(const [slug,values,field] of [
    ["bmi-calculator",{age:"17",unitSystem:"metric",heightCm:"170",weightKg:"70"},"age"],
    ["grade-calculator",{currentGrade:"60",completedWeight:"60",desiredFinalGrade:"70",finalExamWeight:"30"},"finalExamWeight"],
    ["unit-converter",{category:"temperature",value:"0",fromUnit:"meters",toUnit:"fahrenheit"},"fromUnit"]
  ] as const) { const config=findCalculatorBySlug(slug)!; assert.ok(validateAll(config,{...getInitialValues(config),...values})[field]); }
  const bmi=findCalculatorBySlug("bmi-calculator")!;
  const v={...getInitialValues(bmi),age:"30",unitSystem:"uk",heightFeet:"5",heightInches:"7",weightStone:"11",weightExtraLbs:"0"};
  assert.deepEqual(validateAll(bmi,v),{});
  assert.equal(bmi.calculate(parseValues(bmi,v)).bmi,24.1);
});

test("each Phase 3 tool resolves through the public registry with valid related tools", () => {
  for (const { config } of phaseThreeDefinitions) {
    assert.equal(findCalculatorBySlug(config.slug), config, config.slug);
    for (const relatedSlug of config.relatedSlugs ?? []) {
      assert.notEqual(relatedSlug, config.slug);
      assert.ok(findCalculatorBySlug(relatedSlug), config.slug + " links to " + relatedSlug);
    }
  }
});

test("all 50 Phase 4 calculators are registered, indexed and match their worked examples", () => {
  const sitemap = readFileSync(path.join(__dirname, "../../public/sitemap.xml"), "utf8");
  const routes = [...sitemap.matchAll(/<loc>https:\/\/nexoracalculator\.com\/calculators\/([^<]+)<\/loc>/g)]
    .map(match => match[1]);
  assert.equal(routes.length, 184);
  assert.equal(new Set(routes).size, routes.length);
  assert.equal(phaseFourDefinitions.length, 50);
  assert.equal(new Set(phaseFourDefinitions.map(({ config }) => config.slug)).size, 50);
  for (const { config, guide, example } of phaseFourDefinitions) {
    assert.equal(findCalculatorBySlug(config.slug), config, config.slug);
    assert.ok(routes.includes(config.slug), config.slug);
    assert.ok(guide.method && guide.limits && guide.sources.length, config.slug);
    assert.deepEqual(validateAll(config, example.values), {}, config.slug);
    assert.equal(config.calculate(parseValues(config, example.values)).result, example.expected, config.slug);
    for (const relatedSlug of config.relatedSlugs ?? []) {
      assert.notEqual(relatedSlug, config.slug);
      assert.ok(findCalculatorBySlug(relatedSlug), relatedSlug);
    }
  }
});

test("Phase 4 rejects mismatched energy and shift inputs and handles no fuel break-even", () => {
  const solar = findCalculatorBySlug("solar-self-consumption-calculator")!;
  const shift = findCalculatorBySlug("shift-break-deduction-calculator")!;
  const fuel = findCalculatorBySlug("petrol-versus-diesel-break-even-calculator")!;
  assert.ok(validateAll(solar, { generatedEnergy: "100", exportedEnergy: "101" }).exportedEnergy);
  assert.ok(validateAll(shift, { elapsedShiftMinutes: "30", unpaidMinutes: "31" }).unpaidMinutes);
  assert.equal(fuel.calculate({ extraDieselPurchasePrice: 800, petrolCost: 10, dieselCost: 12 }).result,
    "No break-even distance at the entered running costs.");
});

test("Phase 4 whole quantities handle decimal inputs at exact count boundaries", () => {
  const hedge = findCalculatorBySlug("hedge-plant-quantity-calculator")!;
  const seasonTicket = findCalculatorBySlug("commute-season-ticket-break-even-calculator")!;
  assert.equal(hedge.calculate({ hedgeLength: 2.3, spacing: 10, numberOfRows: 1 }).result, "24 plants");
  assert.equal(hedge.calculate({ hedgeLength: 2.299, spacing: 10, numberOfRows: 1 }).result, "23 plants");
  assert.equal(seasonTicket.calculate({ seasonTicketPrice: 2.1, individualReturnFare: 0.3 }).result, "7 trips");
  assert.equal(seasonTicket.calculate({ seasonTicketPrice: 2.11, individualReturnFare: 0.3 }).result, "8 trips");
  assert.equal(seasonTicket.calculate({ seasonTicketPrice: 0.01, individualReturnFare: 1e9 }).result, "1 trips");
});

