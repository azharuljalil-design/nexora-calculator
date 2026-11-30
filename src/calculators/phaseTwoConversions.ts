import { definition, formatResult, numberInput, positive, sources } from "./phaseTwoDefinition";
import type { CalculatorInputConfig } from "@/types/calculatorTypes";
import type { PhaseOneGuideData } from "./phaseOneGuides";

type Unit = [key: string, label: string, factor: number];
type Term = PhaseOneGuideData["terms"][number];
const category = "Conversion Calculators";
const siHistory = "The International System of Units was established in 1960. Its coherent units made it possible to express related measurements with common conversion conventions.";
const imperialHistory = "The UK Units of Measurement Regulations 1995 documented metric equivalents for traditional imperial units, making comparisons between the systems explicit.";

function selections(units: Unit[], from: string, to: string): CalculatorInputConfig[] {
  const options = units.map(([value, label]) => ({ value, label }));
  return [
    { name: "from", label: "Convert from", type: "select", required: true, defaultValue: from, options },
    { name: "to", label: "Convert to", type: "select", required: true, defaultValue: to, options }
  ];
}

function linear(
  slug: string, name: string, units: Unit[], baseUnit: string, history: string, term: Term,
  example: [from: string, to: string, amount: string, expected: string, text: string],
  references: PhaseOneGuideData["sources"], relatedSlugs = ["unit-converter"], minimum = 0
) {
  const [from, to, amount, expected, text] = example;
  const unitMap = new Map(units.map(unit => [unit[0], unit]));
  const method = "Multiply by the source unit’s factor to express the value in " + baseUnit +
    ", then divide by the target unit’s factor. Factors in " + baseUnit + " per unit are " +
    units.map(([, label, factor]) => label + " = " + formatResult(factor)).join(", ") + ".";
  return definition(slug, name, category, "Convert between " + units.map(([, label]) => label).join(", ") + ".",
    [numberInput("amount", "Value", minimum, 1e12), ...selections(units, from, to)],
    values => {
      const source = unitMap.get(String(values.from))!;
      const target = unitMap.get(String(values.to))!;
      return formatResult(Number(values.amount) * (source[2] / target[2])) + " " + target[1];
    },
    "Converted value", history, method,
    [term, ["Source unit", "The unit in which the input is measured.", units.find(unit => unit[0] === from)![1]], ["Target unit", "The unit selected for the converted result.", units.find(unit => unit[0] === to)![1]]],
    { values: { from, to, amount }, expected, text },
    "The conversion assumes the units describe the same quantity. The display rounds to 12 significant figures.",
    references, relatedSlugs);
}

const temperatures: Unit[] = [["c", "°C", 1], ["f", "°F", 1], ["k", "K", 1]];
const absoluteZero: Record<string, number> = { c: -273.15, f: -459.67, k: 0 };
const economy: Unit[] = [["uk", "UK mpg", 1], ["us", "US mpg", 1], ["litres", "L/100 km", 1]];
const ukMpgFactor = 100 * 4.54609 / 1.609344;
const usMpgFactor = 100 * 3.785411784 / 1.609344;

export const phaseTwoConversions = [
  definition("temperature-converter", "Temperature Converter", category, "Convert between Celsius, Fahrenheit and kelvin.",
    [
      { ...numberInput("amount", "Temperature", -459.67, 1e9), validate: (value, values) =>
        Number(value) < absoluteZero[values.from] ? "Enter a temperature at or above absolute zero." : undefined },
      ...selections(temperatures, "c", "f")
    ],
    ({ amount, from, to }) => {
      const n = Number(amount);
      const celsius = from === "f" ? (n - 32) * 5 / 9 : from === "k" ? n - 273.15 : n;
      const result = to === from ? n : to === "f" ? celsius * 9 / 5 + 32 : to === "k" ? Math.max(0, celsius + 273.15) : celsius;
      const label = temperatures.find(([key]) => key === to)![1];
      return formatResult(result) + " " + label;
    },
    "Converted temperature", "Celsius and Fahrenheit originated in eighteenth-century thermometry. The modern SI uses kelvin for thermodynamic temperature, with zero at absolute zero.",
    "Subtract 32 from Fahrenheit and multiply by 5/9 to obtain Celsius. Reverse with Celsius × 9/5 + 32. Add 273.15 to Celsius to obtain kelvin.",
    [["Celsius", "A temperature scale with kelvin-sized degrees and a shifted zero.", "0 °C = 273.15 K"], ["Fahrenheit", "A scale with 180 degrees between the conventional water reference points.", "32 °F = 0 °C"], ["Absolute zero", "The lower limit of thermodynamic temperature.", "0 K"]],
    { values: { amount: "100", from: "c", to: "f" }, expected: "212 °F", text: "100 °C × 9/5 + 32 = 212 °F." },
    "Temperatures below absolute zero are rejected. These formulas convert scale readings.", [sources.si, sources.imperial], ["unit-converter"]),
  linear("speed-converter", "Speed Converter", [["mph", "mph", 0.44704], ["kmh", "km/h", 1 / 3.6], ["ms", "m/s", 1], ["knots", "knots", 1852 / 3600]], "metres per second",
    "Miles per hour persisted in road transport while metres per second became the coherent SI unit. Maritime navigation uses the knot, one nautical mile per hour.",
    ["Knot", "One international nautical mile per hour.", "1 knot ≈ 0.51444 m/s"], ["ms", "kmh", "10", "36 km/h", "10 m/s is 36 km/h because one hour has 3,600 seconds and one kilometre has 1,000 metres."],
    [sources.si, sources.conversions], ["travel-time-calculator", "miles-kilometers-converter"]),
  linear("area-converter", "Area Converter", [["m2", "m²", 1], ["ft2", "ft²", 0.09290304], ["ha", "ha", 10000], ["acre", "acres", 4046.8564224]], "square metres",
    "Land measures such as the acre long predate modern metric practice. The hectare relates land area to the metre by giving a 100 m square a value of one hectare.",
    ["Hectare", "An area of 10,000 square metres.", "1 ha = 10,000 m²"], ["ha", "m2", "1", "10000 m²", "A hectare is the area of a 100 m by 100 m square, or 10,000 m²."],
    [sources.si, sources.conversions], ["rectangle-area-calculator", "unit-converter"]),
  linear("volume-converter", "Volume Converter", [["l", "L", 1], ["ml", "ml", 0.001], ["m3", "m³", 1000], ["ukgal", "UK gal", 4.54609], ["usgal", "US gal", 3.785411784]], "litres",
    imperialHistory, ["Litre", "A volume equal to one cubic decimetre.", "1 m³ = 1,000 L"],
    ["ukgal", "l", "1", "4.54609 L", "One imperial gallon converts to 4.54609 L under the UK definition."],
    [sources.imperial, sources.conversions], ["cooking-volume-converter", "cylinder-volume-calculator"]),
  linear("pressure-converter", "Pressure Converter", [["pa", "Pa", 1], ["kpa", "kPa", 1000], ["bar", "bar", 100000], ["atm", "atm", 101325], ["psi", "psi", 6894.757293168]], "pascals",
    siHistory + " The pascal honours Blaise Pascal, whose work studied fluids and atmospheric pressure.",
    ["Pascal", "One newton of force per square metre.", "1 bar = 100,000 Pa"],
    ["bar", "kpa", "2", "200 kPa", "Two bar equals 200,000 Pa, or 200 kPa."], [sources.si, sources.conversions]),
  linear("energy-converter", "Energy Converter", [["j", "J", 1], ["kj", "kJ", 1000], ["wh", "Wh", 3600], ["kwh", "kWh", 3600000], ["kcal", "kcal (thermochemical)", 4184]], "joules",
    siHistory + " Joules and watt-hours connect mechanical and electrical descriptions of energy.",
    ["Kilowatt-hour", "The energy transferred by 1 kW running for one hour.", "1 kWh = 3,600 kJ"],
    ["kwh", "kj", "1", "3600 kJ", "One kilowatt-hour is 3,600,000 joules, which is 3,600 kJ."], [sources.si, sources.conversions], ["electricity-cost-calculator", "power-converter"]),
  linear("power-converter", "Power Converter", [["w", "W", 1], ["kw", "kW", 1000], ["hp", "hp (mechanical)", 745.6998715822702]], "watts",
    "Mechanical horsepower predates electrical power measurements. It became customary for engines, while the watt became the coherent SI unit for the rate of energy transfer.",
    ["Watt", "One joule transferred per second.", "1 kW = 1,000 W"],
    ["kw", "w", "1.5", "1500 W", "Multiply 1.5 kW by 1,000 to get 1,500 W."], [sources.si, sources.imperial], ["energy-converter", "electricity-cost-calculator"]),
  linear("data-storage-converter", "Data Storage Converter", [["b", "B", 1], ["kb", "kB", 1000], ["mb", "MB", 1e6], ["gb", "GB", 1e9], ["tb", "TB", 1e12], ["kib", "KiB", 1024], ["mib", "MiB", 2 ** 20], ["gib", "GiB", 2 ** 30], ["tib", "TiB", 2 ** 40]], "bytes",
    "The IEC approved binary prefixes in 1998 to distinguish powers of 1,024 used in computing from decimal SI prefixes.",
    ["Kibibyte", "A binary unit equal to 1,024 bytes.", "1 KiB = 1,024 B"],
    ["gib", "mib", "1", "1024 MiB", "1 GiB is 2³⁰ bytes. Divide by 2²⁰ bytes per MiB to get 1,024 MiB."], [sources.binary], ["unit-converter"]),
  definition("fuel-economy-converter", "Fuel Economy Converter", category, "Convert UK and US miles per gallon and litres per 100 kilometres.",
    [positive("amount", "Fuel economy or consumption"), ...selections(economy, "uk", "litres")],
    ({ amount, from, to }) => {
      const n = Number(amount);
      const litres = from === "uk" ? ukMpgFactor / n : from === "us" ? usMpgFactor / n : n;
      const output = from === to ? n : to === "uk" ? ukMpgFactor / litres : to === "us" ? usMpgFactor / litres : litres;
      return formatResult(output) + " " + economy.find(([key]) => key === to)![1];
    }, "Converted fuel figure", imperialHistory + " Different gallon sizes mean that UK and US miles-per-gallon readings are numerically different.",
    "To get litres per 100 km, divide about 282.480936 by UK mpg or 235.214583 by US mpg. Divide the same constant by litres per 100 km for the reverse conversion.",
    [["UK gallon", "An imperial volume of 4.54609 litres.", "Used in UK mpg"], ["US gallon", "A US liquid volume of 3.785411784 litres.", "Used in US mpg"], ["Consumption", "Fuel used for a specified distance.", "5 L/100 km"]],
    { values: { amount: "50", from: "uk", to: "litres" }, expected: "5.64961872664 L/100 km", text: "50 UK mpg is about 282.480936 ÷ 50 = 5.65 L/100 km." },
    "Enter a positive value. This is a unit conversion and does not predict actual vehicle efficiency.", [sources.imperial, sources.conversions], ["fuel-cost-calculator", "speed-converter"]),
  linear("angle-converter", "Angle Converter", [["deg", "°", Math.PI / 180], ["rad", "rad", 1], ["turn", "turns", 2 * Math.PI], ["gon", "gon", Math.PI / 200]], "radians",
    "Degree notation divides a revolution into 360 parts. Radian measure instead uses the ratio of arc length to radius and is the coherent SI convention.",
    ["Radian", "The angle subtending an arc equal to the radius.", "A half-turn is π rad"],
    ["turn", "deg", "0.5", "180 °", "Half a turn is half of 360 degrees, or 180°."], [sources.si, sources.conversions], ["scientific-calculator", "circle-area-calculator"], -1e12),
  linear("time-unit-converter", "Time Unit Converter", [["ms", "ms", 0.001], ["s", "s", 1], ["min", "min", 60], ["h", "h", 3600], ["day", "days", 86400], ["week", "weeks", 604800]], "seconds",
    "The second is an SI base unit. Minutes and hours retain the older base-60 subdivisions used in timekeeping.",
    ["Duration", "A length of elapsed time.", "1.5 hours"],
    ["h", "min", "1.5", "90 min", "One and a half hours multiplied by 60 minutes per hour gives 90 min."], [sources.si, sources.conversions], ["time-duration-calculator", "travel-time-calculator"]),
  linear("cooking-volume-converter", "Cooking Volume Converter", [["ml", "ml", 1], ["l", "L", 1000], ["tsp", "metric tsp (5 ml)", 5], ["tbsp", "metric tbsp (15 ml)", 15], ["cup", "metric cup (250 ml)", 250]],
    "millilitres", "Metric recipe measures coexist with older customary kitchen measures. Recipes written in different countries can use different cup and spoon sizes.",
    ["Metric cup", "The 250 ml cup convention used here.", "1 metric cup = 250 ml"],
    ["tbsp", "ml", "2", "30 ml", "Two 15 ml metric tablespoons contain 30 ml."],
    [sources.si, sources.conversions], ["recipe-scaling-calculator", "volume-converter"])
];
