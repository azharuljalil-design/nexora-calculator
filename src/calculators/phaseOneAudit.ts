import type { CalculatorConfig, CalculatorInputConfig } from "@/types/calculatorTypes";
import { calendarAge, calendarDate, shiftCalendar, isoDate, ukDate, todayUK, durationMinutes, fractionResult, datasetStats, energyEstimate, circumferenceFat } from "@/lib/phaseOneMath";
const number = (n: number) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n);

export function applyPhaseOneAudit(configs: CalculatorConfig[]) {
  for (const config of configs) {
    const input = (name: string, patch: Partial<CalculatorInputConfig>) => {
      const i = config.inputs.findIndex((field) => field.name === name);
      if (i >= 0) config.inputs[i] = { ...config.inputs[i], ...patch } as CalculatorInputConfig;
    };
    if (["amortization-calculator", "compound-interest-calculator", "loan-calculator"].includes(config.slug)) input("currency", { defaultValue: "GBP" });
    if (["bmr-calculator", "tdee-calculator", "calorie-calculator", "body-fat-calculator"].includes(config.slug)) input("age", { min: 18, helperText: "Adult estimate only (18+); not for children, pregnancy or clinical nutrition planning." });
    if (config.slug === "bmi-calculator") {
      config.description = "Calculate adult BMI using metric, pounds or UK stone measurements. Standard categories are a screening reference, not a diagnosis.";
      input("unitSystem", { defaultValue: "metric", options: [{ value: "metric", label: "Metric (cm, kg)" }, { value: "imperial", label: "Imperial (ft/in, lb)" }, { value: "uk", label: "UK (ft/in, stone and lb)" }] });
      config.inputs.unshift({ name: "age", label: "Adult age", type: "number", required: true, min: 18, max: 120, step: 1 });
      for (const name of ["heightCm", "weightKg"]) input(name, { min: 0.1, step: 0.1, showWhen: v => v.unitSystem === "metric", requiredWhen: v => v.unitSystem === "metric" });
      for (const name of ["heightFeet", "heightInches"]) input(name, { min: 0, defaultValue: "0", step: name === "heightFeet" ? 1 : 0.01, max: name === "heightFeet" ? 9 : 11.99, showWhen: v => v.unitSystem !== "metric", requiredWhen: v => v.unitSystem !== "metric" });
      input("weightLbs", { min: .1, step: .1, showWhen: v => v.unitSystem === "imperial", requiredWhen: v => v.unitSystem === "imperial" });
      config.inputs.push({ name: "weightStone", label: "Weight (stone)", type: "number", min: 0, step: 1, showWhen: v => v.unitSystem === "uk", requiredWhen: v => v.unitSystem === "uk" }, { name: "weightExtraLbs", label: "Additional pounds", type: "number", min: 0, max: 13.99, step: .01, defaultValue: "0", showWhen: v => v.unitSystem === "uk" });
      config.calculate = v => {
        const metric = v.unitSystem === "metric";
        const height = metric ? +v.heightCm / 100 : (+v.heightFeet * 12 + +v.heightInches) * .0254;
        const weight = metric ? +v.weightKg : (v.unitSystem === "uk" ? +v.weightStone * 14 + Number(v.weightExtraLbs || 0) : +v.weightLbs) * .45359237;
        if (!(height > 0) || !(weight > 0)) throw new Error("Height and weight must both be greater than zero.");
        const bmi = weight / height ** 2;
        if (!Number.isFinite(bmi) || bmi <= 0) throw new Error("These measurements are outside the supported numerical range.");
        return { bmi: Number(bmi.toFixed(1)), category: bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy weight (standard adult range)" : bmi < 30 ? "Overweight" : "Obesity (standard adult range)" };
      };
      config.resultLabels = { bmi: "Adult BMI", category: "Standard adult category" };
    }
    if (["bmr-calculator", "tdee-calculator", "calorie-calculator"].includes(config.slug)) {
      config.calculate = v => {
        const e = energyEstimate(v);
        return config.slug === "bmr-calculator" ? { bmr: `${number(e.bmr)} kcal/day` } : { restingEnergy: `${number(e.bmr)} kcal/day`, estimatedDailyEnergy: `${number(e.tdee)} kcal/day` };
      };
      config.description = config.slug === "bmr-calculator" ? "Estimate adult resting energy using the Mifflin–St Jeor equation; this is not a daily intake prescription." : "Estimate adult resting and activity-adjusted daily energy. Compare activity assumptions without prescribing weight-loss or weight-gain intakes.";
      config.resultLabels = { bmr: "Estimated resting energy", restingEnergy: "Estimated resting energy", estimatedDailyEnergy: "Estimated total daily energy" };
    }
    if (config.slug === "body-fat-calculator") {
      input("weightKg", { required: false, helperText: "Optional context only; weight is not used by this circumference equation." });
      config.calculate = v => ({ bodyFatPercentage: `${circumferenceFat(v)}%`, interpretation: "Circumference estimate; no clinical or athletic classification is assigned." });
      config.resultLabels = { bodyFatPercentage: "Estimated body fat", interpretation: "Interpretation" };
    }
    if (config.slug === "ideal-weight-calculator") {
      input("heightCm", { min: 152.4, step: .1, helperText: "This historical formula is provided only at heights of at least 5 feet (152.4 cm); it is not a healthy-weight target." });
      config.calculate = v => ({ referenceWeight: `${((v.sex === "female" ? 45.5 : 50) + 2.3 * (+v.heightCm / 2.54 - 60)).toFixed(1)} kg` });
      config.resultLabels = { referenceWeight: "Devine formula reference (not a target)" };
      config.description = "Explore the historical Devine formula for adults at least 152.4 cm tall. It does not establish your ideal weight or a treatment target.";
    }
    if (config.slug === "age-calculator") config.calculate = v => calendarAge(String(v.birthDate), String(v.targetDate || todayUK()));
    if (config.slug === "date-calculator") {
      input("amount", { max: 365000, validate: value => Number.isInteger(+value) ? undefined : "Enter a whole number." });
      config.calculate = v => { const date = shiftCalendar(calendarDate(String(v.startDate)), +v.amount * (v.operation === "subtract" ? -1 : 1), String(v.unit)); return { resultingDate: isoDate(date), ukFormattedDate: ukDate(date), dayOfWeek: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(date) }; };
      config.resultLabels = { resultingDate: "Resulting date (YYYY-MM-DD)", ukFormattedDate: "UK date (DD/MM/YYYY)", dayOfWeek: "Day of week" };
    }
    if (config.slug === "time-duration-calculator") {
      config.resultLabels = { ...config.resultLabels, timeBasis: "Time basis used" };
      config.inputs.push({ name: "timeBasis", label: "Time basis", type: "select", required: true, defaultValue: "wall", options: [{ value: "wall", label: "Wall-clock difference (ignore DST)" }, { value: "device", label: "This device's local timezone (includes DST)" }], helperText: "The device timezone may differ from UK time. Wall-clock mode compares the entered clock readings without offset changes." });
      config.calculate = v => { const minutes = durationMinutes(String(v.startDateTime), String(v.endDateTime), String(v.timeBasis)); return { totalDays: Math.floor(minutes / 1440), totalHours: Math.floor(minutes / 60), totalMinutes: minutes, timeBasis: v.timeBasis === "device" ? `Device timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}` : "Wall-clock difference; daylight-saving changes are not applied" }; };
    }
    if (config.slug === "ovulation-calculator") {
      config.resultLabels = { estimatedOvulationDate: "Modelled ovulation date", fertileWindowStart: "Illustrative window start", fertileWindowEnd: "Illustrative window end" };
      input("averageCycleLength", { validate: value => Number.isInteger(+value) ? undefined : "Enter a whole cycle length." });
      config.calculate = v => { const start = calendarDate(String(v.lastPeriodStartDate)); const ovulation = shiftCalendar(start, +v.averageCycleLength - 14, "days"); return { estimatedOvulationDate: isoDate(ovulation), fertileWindowStart: isoDate(shiftCalendar(ovulation, -5, "days")), fertileWindowEnd: isoDate(shiftCalendar(ovulation, 1, "days")) }; };
    }
    if (config.slug === "pregnancy-calculator") {
      input("lastMenstrualPeriodDate", { validate: value => value > todayUK() ? "The last period start cannot be in the future." : undefined });
      config.calculate = v => { const lmp = calendarDate(String(v.lastMenstrualPeriodDate)); const days = Math.round((+calendarDate(todayUK()) - +lmp) / 86400000); const weeks = Math.floor(days / 7); return { estimatedDueDate: isoDate(shiftCalendar(lmp, 280, "days")), currentPregnancyWeek: `${weeks} week${weeks === 1 ? "" : "s"} ${days % 7} day${days % 7 === 1 ? "" : "s"} since LMP`, trimester: weeks < 13 ? "First trimester (date-based estimate)" : weeks < 28 ? "Second trimester (date-based estimate)" : "Third trimester (date-based estimate)" }; };
      config.resultLabels = { estimatedDueDate: "Estimated due date", currentPregnancyWeek: "Completed weeks and days since LMP", trimester: "Estimated trimester" };
    }
    if (config.slug === "fraction-calculator") config.calculate = v => fractionResult(String(v.fraction1), String(v.fraction2), String(v.operator));
    if (config.slug === "standard-deviation-calculator") {
      input("listOfNumbers", { helperText: "Enter numbers separated by commas or spaces. Every entry must be numeric; sample mode needs at least two values.", validate: (value, values) => { try { datasetStats(value, values.mode); } catch (e) { return (e as Error).message; } } });
      config.calculate = v => datasetStats(String(v.listOfNumbers), String(v.mode));
    }
    if (config.slug === "grade-calculator") {
      input("finalExamWeight", { validate: (value, values) => Math.abs(+value + +values.completedWeight - 100) > .000001 ? "Completed and final exam weights must add to 100%." : undefined });
    }
    if (config.slug === "gpa-calculator") {
      for (let n = 1; n <= 8; n++) input(`course${n}Credits`, { min: .01, step: .01 });
      config.description = "Calculate a credit-weighted estimate on a simple US-style 4.0 scale. This is not a conversion to a UK degree classification.";
    }
    if (config.slug === "salary-calculator") {
      config.name = "Manual Salary Deduction Calculator";
      config.description = "Apply your own effective deduction percentage to gross pay. For actual UK tax bands and employee NI estimates, use the separate UK Income Tax Calculator.";
      input("taxRate", { label: "Your effective deduction rate (%)", max: 100 });
      input("grossSalary", { max: 1e12, step: .01 });
      config.resultLabels = { taxAmount: "Deductions at your entered rate", netSalary: "Pay after your entered deductions" };
      config.relatedSlugs = ["income-tax-calculator", "salary-to-hourly-calculator", "hourly-to-salary-calculator"];
    }
    if (config.slug === "sales-tax-calculator") {
      config.name = "US Sales Tax Calculator";
      config.description = "Estimate US sales tax using a manually entered rate. This is not UK VAT; use the UK VAT Calculator for UK price breakdowns.";
      input("amount", { step: .01, max: 1e12 });
    }
    if (config.slug === "unit-converter") input("value", { max: 1e100, validate: (value, values) => values.category !== "temperature" && +value < 0 ? "Enter a non-negative length or mass." : values.category === "temperature" && ((values.fromUnit === "celsius" && +value < -273.15) || (values.fromUnit === "fahrenheit" && +value < -459.67)) ? "Temperature cannot be below absolute zero." : undefined });
    if (config.slug === "miles-kilometers-converter") { config.name = "Miles and Kilometres Converter"; input("value", { step: .0001, max: 1e100 }); }
    if (config.slug === "pounds-kilograms-converter") input("value", { step: .0001 });
  }
}
