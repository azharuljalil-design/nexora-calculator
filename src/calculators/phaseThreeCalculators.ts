import { phaseThreeHome } from "./phaseThreeHome";
import { phaseThreeMoney } from "./phaseThreeMoney";
import { phaseThreeStatutory } from "./phaseThreeStatutory";
import { phaseThreeTechnical } from "./phaseThreeTechnical";
import { phaseThreeWork } from "./phaseThreeWork";
import type { CalculatorChart } from "./phaseThreeDefinition";
import { formatCurrency } from "../lib/format";
import { definition, numberInput, positive, type Values } from "./phaseTwoDefinition";

const financial = "Financial Calculators";
const dailyLife = "Daily Life Calculators";

export function annualProRataSalary({ fullTimeSalary, fullTimeHours, partTimeHours }: Values) {
  return Number(fullTimeSalary) * Number(partTimeHours) / Number(fullTimeHours);
}

const proRataSalary = definition(
  "pro-rata-salary-calculator", "UK Pro Rata Salary Calculator", financial,
  "Calculate annual and monthly gross part-time pay from a full-time salary and contracted weekly hours.",
  [
    numberInput("fullTimeSalary", "Full-time annual salary (£)"),
    numberInput("fullTimeHours", "Full-time hours per week", 0.01, 168),
    {
      ...numberInput("partTimeHours", "Part-time hours per week", 0, 168),
      validate: (hours, values) => Number(hours) > Number(values.fullTimeHours)
        ? "Part-time hours cannot exceed the full-time hours."
        : undefined
    }
  ],
  values => formatCurrency(annualProRataSalary(values), "GBP"),
  "Annual gross part-time salary",
  "In UK employment, the pro rata principle expresses pay or benefits in proportion to a comparable full-time schedule. Employers set their own full-time contracted hours.",
  "Divide the proposed weekly hours by the comparable full-time weekly hours, then multiply by the full-time annual salary. Divide the annual result by 12 for the average monthly gross amount.",
  [
    ["Full-time equivalent salary", "Annual salary for the comparable full-time role.", "£32,500 for 37.5 hours per week."],
    ["Contracted hours", "The agreed weekly hours for each work pattern.", "22.5 hours part-time versus 37.5 full-time."],
    ["Pro rata fraction", "Part-time hours divided by full-time hours.", "22.5 ÷ 37.5 = 0.6, or 60%."]
  ],
  { values: { fullTimeSalary: "32500", fullTimeHours: "37.5", partTimeHours: "22.5" }, expected: "£19,500.00", text: "£32,500 × 22.5 ÷ 37.5 gives £19,500 a year, or £1,625 a month before deductions." },
  "Use comparable roles and consistent contracted hours. This estimate excludes Income Tax, National Insurance, pensions, overtime and any term-time or part-year pay adjustment.",
  [["GOV.UK: part-time workers’ rights", "https://www.gov.uk/part-time-worker-rights"]],
  ["hourly-to-salary-calculator", "salary-to-hourly-calculator", "income-tax-calculator"]
);

proRataSalary.config.calculate = values => {
  const annual = annualProRataSalary(values);
  return { result: formatCurrency(annual, "GBP"), monthly: formatCurrency(annual / 12, "GBP") };
};
proRataSalary.config.resultLabels = { ...proRataSalary.config.resultLabels, monthly: "Average monthly gross pay" };
proRataSalary.guide.visual = "The bars compare annual gross pay in pounds for the full-time and part-time schedules.";

const cubicMetreFactors: Record<string, number> = { metric: 1, imperial: 2.83, cubicFeet: 0.0283 };
const gasMeter = definition(
  "gas-meter-to-kwh-calculator", "UK Gas Meter Reading to kWh Calculator", dailyLife,
  "Convert metric or imperial gas meter readings to billed energy in kWh using the calorific value from your bill.",
  [
    {
      name: "unit", label: "Gas meter reading unit", type: "select", required: true, defaultValue: "metric",
      options: [
        { value: "metric", label: "Cubic metres (m³)" },
        { value: "imperial", label: "Hundreds of cubic feet (typical imperial meter reading)" },
        { value: "cubicFeet", label: "Individual cubic feet (ft³)" }
      ]
    },
    numberInput("previous", "Previous meter reading"),
    {
      ...numberInput("current", "Current meter reading"),
      validate: (reading, values) => Number(reading) < Number(values.previous)
        ? "The current reading must be at least the previous reading."
        : undefined
    },
    { ...numberInput("calorificValue", "Calorific value (MJ/m³)", 38, 41), helperText: "Enter the calorific value shown on your bill." }
  ],
  ({ previous, current, unit, calorificValue }) => {
    const cubicMetres = (Number(current) - Number(previous)) * cubicMetreFactors[String(unit)];
    const energy = cubicMetres * Number(calorificValue) * 1.02264 / 3.6;
    return energy.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " kWh";
  },
  "Estimated gas energy used",
  "Gas meters measure volume. The Gas (Calculation of Thermal Energy) Regulations 1996 set conversion factors that allow suppliers to bill by energy in kilowatt-hours.",
  "Subtract the previous reading. Convert the difference to cubic metres using 2.83 for hundreds of cubic feet or 0.0283 for individual cubic feet. Multiply by the calorific value and 1.02264, then divide by 3.6.",
  [
    ["Meter reading", "The accumulated volume recorded by the meter.", "1,010 minus 1,000 gives 10 meter units used."],
    ["Calorific value", "The heat energy available per cubic metre.", "39.5 MJ/m³."],
    ["Volume correction", "A factor to account for temperature and pressure.", "Multiply the volume by 1.02264."]
  ],
  { values: { unit: "metric", previous: "1000", current: "1010", calorificValue: "39.5" }, expected: "112.21 kWh", text: "10 m³ × 39.5 × 1.02264 ÷ 3.6 gives approximately 112.21 kWh." },
  "Use readings from the same meter and enter the unit shown on the meter or bill. A rollover or meter replacement needs separate readings. This estimate excludes the unit rate, standing charge and supplier rounding.",
  [["GOV.UK: gas meter readings and bill calculation", "https://www.gov.uk/guidance/gas-meter-readings-and-bill-calculation"]],
  ["electricity-cost-calculator", "energy-converter"]
);

const evCharging = definition(
  "ev-charging-cost-calculator", "UK EV Charging Cost Calculator", dailyLife,
  "Estimate electric car charging costs in pounds using usable battery capacity, charge percentages, efficiency and a home or public tariff.",
  [
    { ...positive("capacity", "Usable battery capacity (kWh)"), max: 1000 },
    numberInput("startCharge", "Starting battery charge (%)", 0, 100),
    {
      ...numberInput("targetCharge", "Target battery charge (%)", 0, 100),
      validate: (target, values) => Number(target) < Number(values.startCharge)
        ? "The target charge must be at least the starting charge."
        : undefined
    },
    { ...numberInput("efficiency", "Charging efficiency (%)", 1, 100), defaultValue: "90", helperText: "90% is an illustrative assumption. For a tariff based on energy delivered to the battery, use 100%." },
    numberInput("unitRate", "Electricity unit rate (pence per kWh)", 0, 1000)
  ],
  ({ capacity, startCharge, targetCharge, efficiency, unitRate }) => {
    const billedEnergy = Number(capacity) * (Number(targetCharge) - Number(startCharge)) / Number(efficiency);
    return formatCurrency(billedEnergy * Number(unitRate) / 100, "GBP");
  },
  "Estimated EV charging cost",
  "Electric vehicle charging tariffs often quote a price per kilowatt-hour. Comparing energy prices on that common basis helps when a driver can choose between a home tariff and a public charger.",
  "Multiply usable battery capacity by the change in state of charge as a fraction. Divide by charging efficiency as a fraction to estimate billed energy, then multiply by the tariff in pounds per kWh.",
  [
    ["Usable capacity", "The energy the driver can draw from a full battery.", "60 kWh."],
    ["State of charge", "The percentage of usable capacity currently charged.", "Charging from 20% to 80% adds 60 percentage points."],
    ["Charging efficiency", "The share of billed energy that reaches the battery in this model.", "90% means 40 kWh billed delivers 36 kWh to the battery."]
  ],
  { values: { capacity: "60", startCharge: "20", targetCharge: "80", efficiency: "90", unitRate: "30" }, expected: "£12.00", text: "60 kWh × 60% gives 36 kWh added to the battery. At 90% efficiency, 40 kWh is billed. At 30p per kWh the charge costs £12." },
  "Use the tariff and billing basis for the chosen charger. Efficiency varies with temperature, equipment and vehicle. The estimate excludes session, parking, standing and time-based charges.",
  [["Energy Saving Trust: charging electric vehicles", "https://energysavingtrust.org.uk/advice/charging-electric-vehicles"]],
  ["electricity-cost-calculator", "fuel-cost-calculator", "energy-converter"]
);

export const phaseThreeAdditional = [
  ...phaseThreeStatutory, ...phaseThreeMoney, ...phaseThreeHome, ...phaseThreeWork, ...phaseThreeTechnical
];
export const phaseThreeDefinitions = [proRataSalary, gasMeter, evCharging, ...phaseThreeAdditional];

export function phaseThreeChart(slug: string, values: Values): CalculatorChart | undefined {
  return phaseThreeAdditional.find(({ config }) => config.slug === slug)?.chart?.(values);
}
export const phaseThreeCalculators = phaseThreeDefinitions.map(({ config }) => config);
export const phaseThreeGuides = Object.fromEntries(phaseThreeDefinitions.map(({ config, guide }) => [config.slug, guide]));
