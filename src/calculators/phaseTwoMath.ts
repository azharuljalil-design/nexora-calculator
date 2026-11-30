import { definition, formatResult, numberInput, positive, sources, type Values } from "./phaseTwoDefinition";
import type { CalculatorInputConfig } from "@/types/calculatorTypes";
import type { PhaseOneGuideData } from "./phaseOneGuides";

type Term = PhaseOneGuideData["terms"][number];
const category = "Math Calculators";
const statsHistory = "Descriptive statistics grew from the need to summarise observations in fields such as astronomy and government administration. Measures of centre and spread answer different questions about those observations.";
const integerHistory = "Euclid’s Elements, compiled around 300 BCE, includes systematic methods for comparing whole numbers and determining common divisors.";
const countingHistory = "Counting arrangements became a subject of systematic study in early probability and combinatorics. The distinction between ordered and unordered selections remains central to both subjects.";
const list: CalculatorInputConfig = { name: "data", label: "Numbers separated by commas or spaces", type: "textarea", required: true };
function numbers(data: string | number) {
  const tokens = String(data).trim().split(/[\s,]+/);
  if (tokens.length > 1000 || tokens.some(token => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(token) || Math.abs(Number(token)) > 1e9)) {
    throw new RangeError("Enter up to 1,000 numbers between -1 billion and 1 billion.");
  }
  return tokens.map(Number);
}

function statistic(slug: string, name: string, method: string, terms: Term[], expected: string, example: string, solve: (list: number[]) => number | string) {
  return definition(slug, name, category, method, [list], ({ data }) => solve(numbers(data)), name.replace(" Calculator", ""),
    statsHistory, method, terms, { values: { data: "2, 3, 3, 8" }, expected, text: example },
    "Use up to 1,000 numeric observations on the same scale. Results describe the entered data and depend on which observations are included.",
    [sources.statistics, sources.maths], ["standard-deviation-calculator", "mean-calculator", "median-calculator"]);
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

const whole = (name: string, label: string, min = 1, max = 1e9) => numberInput(name, label, min, max, 1);
const pair = [whole("a", "First whole number"), whole("b", "Second whole number")];
const factors = (n: number) => {
  const low: number[] = [];
  const high: number[] = [];
  for (let k = 1; k * k <= n; k++) {
    if (n % k !== 0) continue;
    low.push(k);
    if (k * k !== n) high.push(n / k);
  }
  return [...low, ...high.reverse()];
};
const arrangements = (n: number, r: number) => {
  let result = BigInt(1);
  for (let i = 0; i < r; i++) result *= BigInt(n - i);
  return result;
};
const order = [
  whole("n", "Number of distinct items", 0, 100),
  {
    ...whole("r", "Items to select", 0, 100),
    validate: (raw: string, values: Record<string, string>) => {
      if (!Number.isInteger(Number(raw))) return "Enter a whole number.";
      if (Number(raw) > Number(values.n)) return "Choose no more items than are available.";
    }
  }
];
const resultExample = (values: Record<string, string>, expected: string, text: string) => ({ values, expected, text });
const positiveIntegers = "Enter positive whole numbers within the limits shown. The displayed result is exact.";
const countingLimits = "Items are distinct and selected without replacement. Enter up to 100 items. Results use exact whole-number arithmetic.";

export const phaseTwoMath = [
  statistic("mean-calculator", "Mean Calculator", "Add the observations and divide the total by their count.",
    [["Observation", "One data value.", "8"], ["Count", "The number of observations.", "4"], ["Sum", "The total of the values.", "16"]],
    "4", "For 2, 3, 3 and 8, the mean is (2 + 3 + 3 + 8) ÷ 4 = 4.", v => v.reduce((a, b) => a + b, 0) / v.length),
  statistic("median-calculator", "Median Calculator", "Sort the values. Use the middle observation, or average the two middle observations for an even count.",
    [["Ordered data", "Values arranged from smallest to largest.", "2, 3, 3, 8"], ["Middle values", "The central pair when the count is even.", "3 and 3"], ["Median", "The centre of the ordered observations.", "3"]],
    "3", "The two middle observations in 2, 3, 3 and 8 are both 3. Their average is 3.", v => {
      v.sort((a, b) => a - b);
      return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2;
    }),
  statistic("mode-calculator", "Mode Calculator", "Count each value’s occurrences and report all values tied for the highest repeated frequency.",
    [["Frequency", "How often an observation occurs.", "3 occurs twice"], ["Mode", "An observation with the highest repeated frequency.", "3"], ["Tie", "Two or more values share that frequency.", "1 and 2 in 1, 1, 2, 2"]],
    "3", "In 2, 3, 3 and 8, only 3 occurs twice, so it is the mode.", v => {
      const counts = new Map<number, number>();
      for (const n of v) counts.set(n, (counts.get(n) ?? 0) + 1);
      const max = Math.max(...counts.values());
      return max === 1 ? "No repeated value" : [...counts].filter(([, count]) => count === max).map(([n]) => n).sort((a, b) => a - b).join(", ");
    }),
  statistic("range-calculator", "Range Calculator", "Subtract the smallest observation from the largest observation.",
    [["Minimum", "The smallest observation.", "2"], ["Maximum", "The largest observation.", "8"], ["Range", "The distance between the two extremes.", "6"]],
    "6", "The range of 2, 3, 3 and 8 is 8 − 2 = 6.", v => Math.max(...v) - Math.min(...v)),

  definition("weighted-average-calculator", "Weighted Average Calculator", category, "Find a mean for two values that have different weights.",
    [numberInput("a", "First value", -1e9), positive("wa", "First weight"), numberInput("b", "Second value", -1e9), positive("wb", "Second weight")],
    ({ a, wa, b, wb }) => (Number(a) * Number(wa) + Number(b) * Number(wb)) / (Number(wa) + Number(wb)), "Weighted average",
    statsHistory, "Multiply each value by its weight, add the two products, and divide by the sum of the weights.",
    [["Weight", "The relative contribution assigned to a value.", "3"], ["Weighted product", "A value multiplied by its weight.", "80 × 3 = 240"], ["Total weight", "The sum of the weights.", "3 + 1 = 4"]],
    resultExample({ a: "80", wa: "3", b: "60", wb: "1" }, "75", "Give 80 a weight of 3 and 60 a weight of 1. The result is (240 + 60) ÷ 4 = 75."),
    "Both weights must be positive. Weights can be counts or relative importance on the same basis.", [sources.statistics], ["mean-calculator", "grade-calculator", "percentage-calculator"]),

  definition("ratio-calculator", "Ratio Simplifier", category, "Reduce two positive whole numbers to the simplest equivalent ratio.", pair,
    ({ a, b }) => { const d = gcd(Number(a), Number(b)); return Number(a) / d + ":" + Number(b) / d; }, "Simplified ratio",
    integerHistory, "Divide both terms by their greatest common divisor.",
    [["Ratio", "A comparison of two quantities by division.", "12:18"], ["Common divisor", "A whole number that divides both terms.", "6"], ["Equivalent ratio", "A ratio with the same relative sizes.", "2:3"]],
    resultExample({ a: "12", b: "18" }, "2:3", "The greatest common divisor of 12 and 18 is 6. Dividing both terms by 6 gives 2:3."),
    positiveIntegers, [sources.maths], ["greatest-common-divisor-calculator", "proportion-calculator", "fraction-calculator"]),

  definition("proportion-calculator", "Direct Proportion Calculator", category, "Find a missing value in a direct proportion a:b = c:x.",
    [positive("a", "First term a"), positive("b", "Second term b"), positive("c", "Third term c")],
    ({ a, b, c }) => Number(b) * Number(c) / Number(a), "Missing value x",
    "Proportional reasoning was formalised in ancient Greek geometry and later became a practical arithmetic method for trade and measurement.",
    "Solve a:b = c:x by multiplying b by c and dividing by a.",
    [["Direct proportion", "Two ratios with the same relative size.", "2:5 = 6:15"], ["Scale factor", "The amount one corresponding term is multiplied by.", "6 ÷ 2 = 3"], ["Cross product", "Products of opposite terms in equivalent ratios.", "2 × 15 = 5 × 6"]],
    resultExample({ a: "2", b: "5", c: "6" }, "15", "For 2:5 = 6:x, compute 5 × 6 ÷ 2 = 15."),
    "This form uses positive terms and assumes a direct proportional relationship.", [sources.maths], ["ratio-calculator", "recipe-scaling-calculator", "percentage-calculator"]),

  definition("greatest-common-divisor-calculator", "Greatest Common Divisor Calculator", category, "Find the largest whole number that divides both inputs.", pair,
    ({ a, b }) => gcd(Number(a), Number(b)), "Greatest common divisor", integerHistory,
    "Replace the larger pair with the divisor and remainder until the remainder is zero. The last nonzero divisor is the answer.",
    [["Divisor", "A whole number that divides another without remainder.", "6 divides 18"], ["Remainder", "What remains after whole-number division.", "18 ÷ 12 leaves 6"], ["GCD", "The largest shared divisor.", "GCD of 12 and 18 is 6"]],
    resultExample({ a: "12", b: "18" }, "6", "18 leaves 6 when divided by 12. Dividing 12 by 6 leaves zero, so the GCD is 6."),
    positiveIntegers, [sources.maths], ["least-common-multiple-calculator", "ratio-calculator", "factors-calculator"]),

  definition("least-common-multiple-calculator", "Least Common Multiple Calculator", category, "Find the smallest positive whole number divisible by both inputs.", pair,
    ({ a, b }) => (BigInt(Number(a) / gcd(Number(a), Number(b))) * BigInt(Number(b))).toString(), "Least common multiple", integerHistory,
    "Divide the first number by the greatest common divisor, then multiply by the second number.",
    [["Multiple", "The product of a number and a whole number.", "12 = 4 × 3"], ["Common multiple", "A multiple of both inputs.", "24 is shared by 4 and 6"], ["LCM", "The smallest positive shared multiple.", "12 for 4 and 6"]],
    resultExample({ a: "4", b: "6" }, "12", "The GCD of 4 and 6 is 2, so the LCM is (4 ÷ 2) × 6 = 12."),
    positiveIntegers, [sources.maths], ["greatest-common-divisor-calculator", "factors-calculator", "fraction-calculator"]),

  definition("prime-number-checker", "Prime Number Checker", category, "Check whether a positive whole number is prime.",
    [whole("n", "Whole number")], ({ n }) => Number(n) === 1 ? "Neither prime nor composite" : factors(Number(n)).length === 2 ? "Prime" : "Composite",
    "Classification", integerHistory, "Check for divisors up to the square root. A number greater than one with only 1 and itself as factors is prime.",
    [["Prime", "An integer greater than one with two positive factors.", "13"], ["Composite", "An integer greater than one with more than two positive factors.", "12"], ["Trial divisor", "A candidate tested for exact division.", "3 divides 12"]],
    resultExample({ n: "13" }, "Prime", "13 has no divisor other than 1 or 13, so it is prime."),
    "Enter a whole number from 1 to 1 billion. By convention, 1 is neither prime nor composite.", [sources.maths], ["factors-calculator", "greatest-common-divisor-calculator"]),

  definition("factors-calculator", "Factors Calculator", category, "List the positive whole-number factors of an integer.",
    [whole("n", "Whole number")], ({ n }) => factors(Number(n)).join(", "), "Positive factors", integerHistory,
    "Test candidates up to the square root. If d divides n, include both d and n ÷ d. Include the square root once for perfect squares.",
    [["Factor", "A positive integer that divides the input exactly.", "3 divides 12"], ["Factor pair", "Two factors whose product is the number.", "3 and 4"], ["Perfect square", "The square of a whole number.", "36 = 6 × 6"]],
    resultExample({ n: "12" }, "1, 2, 3, 4, 6, 12", "The factor pairs (1, 12), (2, 6) and (3, 4) give the six listed factors."),
    positiveIntegers, [sources.maths], ["prime-number-checker", "greatest-common-divisor-calculator"]),

  definition("factorial-calculator", "Factorial Calculator", category, "Compute n factorial exactly for whole numbers up to 100.",
    [whole("n", "Whole number n", 0, 100)], ({ n }) => arrangements(Number(n), Number(n)).toString(), "Factorial", countingHistory,
    "Multiply the whole numbers from 1 through n. The empty product for zero is 1.",
    [["Factorial", "The product of positive integers up to n.", "5! = 120"], ["Factor", "One number in the product.", "4 in 5!"], ["Empty product", "A product with no factors, defined as one.", "0! = 1"]],
    resultExample({ n: "5" }, "120", "5! = 5 × 4 × 3 × 2 × 1 = 120."), "Enter a whole number from 0 to 100.",
    [sources.maths], ["combination-calculator", "permutation-calculator"]),
  definition("combination-calculator", "Combination Calculator", category, "Count selections of distinct items when order does not matter.", order,
    ({ n, r }) => (arrangements(Number(n), Number(r)) / arrangements(Number(r), Number(r))).toString(), "Unordered selections",
    countingHistory, "Calculate n! ÷ (r! × (n − r)!). Dividing by r! removes the ordering of each selection.",
    [["Combination", "A selection where order does not matter.", "AB and BA are one selection"], ["Population size", "The number of available distinct items.", "5"], ["Selection size", "The number of chosen items.", "2"]],
    resultExample({ n: "5", r: "2" }, "10", "Choosing two from five gives (5 × 4) ÷ (2 × 1) = 10."),
    countingLimits, [sources.maths], ["permutation-calculator", "factorial-calculator"]),
  definition("permutation-calculator", "Permutation Calculator", category, "Count ordered arrangements of distinct items.", order,
    ({ n, r }) => arrangements(Number(n), Number(r)).toString(), "Ordered arrangements", countingHistory,
    "Multiply the available choices at each of r positions, starting at n and reducing by one per position.",
    [["Permutation", "An ordering of distinct items.", "AB and BA count separately"], ["Position", "A place in the arrangement.", "First or second"], ["Without replacement", "Each item can appear at most once.", "AA is excluded"]],
    resultExample({ n: "5", r: "2" }, "20", "There are five choices for the first position and four for the second, so 5 × 4 = 20."),
    countingLimits, [sources.maths], ["combination-calculator", "factorial-calculator"]),
  definition("quadratic-equation-calculator", "Quadratic Equation Calculator", category, "Find the real solutions to ax² + bx + c = 0.",
    [
      { ...numberInput("a", "Coefficient a", -1e9), validate: raw => Number(raw) === 0 ? "The quadratic coefficient must be nonzero." : undefined },
      numberInput("b", "Coefficient b", -1e9), numberInput("c", "Coefficient c", -1e9)
    ],
    (values: Values) => {
      const a = Number(values.a), b = Number(values.b), c = Number(values.c);
      const d = b * b - 4 * a * c;
      if (d < 0) return "No real roots";
      if (d === 0) return formatResult(-b / (2 * a));
      const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(d)) / 2;
      return [q / a, c / q].sort((x, y) => x - y).map(formatResult).join(", ");
    },
    "Real roots", "By the ninth century, al-Khwarizmi presented rules for quadratic problems and justified them geometrically by completing the square.",
    "Use the discriminant b² − 4ac to determine how many real roots exist, then solve using the quadratic formula.",
    [["Coefficient", "A number multiplying a power of x.", "a = 1 in x² − 5x + 6"], ["Discriminant", "The expression that determines the number of real roots.", "25 − 24 = 1"], ["Root", "A value that makes the equation equal zero.", "2"]],
    resultExample({ a: "1", b: "-5", c: "6" }, "2, 3", "For x² − 5x + 6 = 0, the discriminant is 1 and the real roots are 2 and 3."),
    "This calculator handles real roots. Decimal inputs and displayed results use floating-point arithmetic.", [sources.quadratic, sources.maths], ["scientific-calculator", "pythagorean-theorem-calculator"])
];
