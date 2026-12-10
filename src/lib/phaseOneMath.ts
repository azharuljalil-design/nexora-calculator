const DAY = 86400000;
export function calendarDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Enter a valid calendar date.");
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(y, m - 1, d); date.setUTCHours(0, 0, 0, 0);
  if (y < 1 || date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) throw new Error("Enter a valid calendar date.");
  return date;
}
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
export const ukDate = (date: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(date);
export function todayUK() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const p = (name: string) => parts.find((part) => part.type === name)!.value;
  return `${p("year")}-${p("month")}-${p("day")}`;
}
export function shiftCalendar(start: Date, amount: number, unit: string): Date {
  if (!Number.isSafeInteger(amount) || Math.abs(amount) > 365000) throw new Error("Enter a whole amount no greater than 365,000.");
  const date = new Date(start);
  if (unit === "days" || unit === "weeks") date.setUTCDate(date.getUTCDate() + amount * (unit === "weeks" ? 7 : 1));
  else if (unit === "months" || unit === "years") {
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + amount * (unit === "years" ? 12 : 1));
    const end = new Date(date); end.setUTCMonth(end.getUTCMonth() + 1); end.setUTCDate(0);
    date.setUTCDate(Math.min(day, end.getUTCDate()));
  } else throw new Error("Choose a supported date unit.");
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) throw new Error("The resulting date is outside years 0001 to 9999.");
  return date;
}
export function calendarAge(birth: string, target: string) {
  const start = calendarDate(birth), end = calendarDate(target);
  if (end < start) throw new Error("Target date cannot be before date of birth.");
  let years = end.getUTCFullYear() - start.getUTCFullYear();
  if (shiftCalendar(start, years, "years") > end) years--;
  const anniversary = shiftCalendar(start, years, "years");
  let months = (end.getUTCFullYear() - anniversary.getUTCFullYear()) * 12 + end.getUTCMonth() - anniversary.getUTCMonth();
  if (shiftCalendar(anniversary, months, "months") > end) months--;
  const days = Math.round((+end - +shiftCalendar(anniversary, months, "months")) / DAY);
  const totalDays = Math.round((+end - +start) / DAY);
  return { years, months, days, totalMonths: years * 12 + months, totalWeeks: Math.floor(totalDays / 7), totalDays };
}
export function durationMinutes(start: string, end: string, basis: string) {
  const wall = (value: string) => {
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
    if (!match || +match[2] > 23 || +match[3] > 59 || +(match[4] || 0) > 59) throw new Error("Enter valid start and end date-times.");
    return +calendarDate(match[1]) + (+match[2] * 3600 + +match[3] * 60 + +(match[4] || 0)) * 1000;
  };
  const a = wall(start), b = wall(end);
  const elapsed = basis === "device" ? +new Date(end) - +new Date(start) : b - a;
  if (!Number.isFinite(elapsed) || elapsed < 0) throw new Error("End must be at or after start.");
  return Math.floor(elapsed / 60000);
}
export function fractionResult(first: string, second: string, op: string) {
  const parse = (raw: string) => {
    if (raw.length > 210 || !/^\s*[+-]?\d{1,100}\s*\/\s*[+-]?\d{1,100}\s*$/.test(raw)) throw new Error("Use integer numerator/denominator, for example -3/4.");
    const [n, d] = raw.split("/").map((s) => BigInt(s.trim()));
    if (d === 0n) throw new Error("A denominator cannot be zero.");
    return { n, d };
  };
  const a = parse(first), b = parse(second);
  let n: bigint, d: bigint;
  if (op === "+" || op === "-") { n = a.n * b.d + (op === "+" ? 1n : -1n) * b.n * a.d; d = a.d * b.d; }
  else if (op === "*") { n = a.n * b.n; d = a.d * b.d; }
  else if (op === "/") { if (b.n === 0n) throw new Error("Cannot divide by a zero fraction."); n = a.n * b.d; d = a.d * b.n; }
  else throw new Error("Choose a fraction operation.");
  let x = n < 0n ? -n : n, y = d < 0n ? -d : d;
  while (y !== 0n) [x, y] = [y, x % y];
  let nn = n / (x || 1n), dd = d / (x || 1n);
  if (dd < 0n) { nn = -nn; dd = -dd; }
  return { resultFraction: `${n}/${d}`, simplifiedFraction: `${nn}/${dd}`, decimalEquivalent: Number((Number(nn) / Number(dd)).toFixed(6)) };
}
export function numericDataset(raw: string) {
  if (raw.length > 200000) throw new Error("Use no more than 10,000 numbers.");
  const parts = raw.trim().split(/[\s,]+/).filter(Boolean);
  if (!parts.length || parts.length > 10000) throw new Error("Enter between 1 and 10,000 numbers.");
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n) || Math.abs(n) > 1e100)) throw new Error("Every entry must be a finite number with magnitude at most 1e100.");
  return nums;
}
export function datasetStats(raw: string, mode: string) {
  const nums = numericDataset(raw);
  if (mode !== "sample" && mode !== "population") throw new Error("Choose sample or population.");
  if (mode === "sample" && nums.length < 2) throw new Error("Sample standard deviation needs at least two numbers.");
  const origin = nums[0];
  let sum = 0, correction = 0, centredMean = 0, m2 = 0;
  nums.forEach((n, i) => {
    const nextSum = sum + n;
    correction += Math.abs(sum) >= Math.abs(n) ? (sum - nextSum) + n : (n - nextSum) + sum;
    sum = nextSum;
    // Preserve small differences between observations with a large common offset.
    const centred = n - origin;
    const delta = centred - centredMean;
    centredMean += delta / (i + 1);
    m2 += delta * (centred - centredMean);
  });
  const mean = (sum + correction) / nums.length;
  const variance = Math.max(0, m2 / (nums.length - (mode === "sample" ? 1 : 0)));
  return { mean: Number(mean.toFixed(6)), variance: Number(variance.toFixed(6)), standardDeviation: Number(Math.sqrt(variance).toFixed(6)) };
}
export function energyEstimate(values: Record<string, number | string>) {
  const age = Number(values.age), weight = Number(values.weightKg), height = Number(values.heightCm);
  if (![age, weight, height].every(Number.isFinite) || age < 18 || age > 120 || weight <= 0 || height <= 0) throw new Error("Use valid measurements for an adult aged 18 or over.");
  const bmr = 10 * weight + 6.25 * height - 5 * age + (values.sex === "female" ? -161 : 5);
  if (bmr <= 0) throw new Error("These measurements are outside the useful range of this estimation equation.");
  const factors: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, veryActive: 1.9 };
  return { bmr, tdee: bmr * (factors[String(values.activityLevel)] || 1.2), factors };
}
export function circumferenceFat(values: Record<string, number | string>) {
  const height = +values.heightCm, waist = +values.waistCm, neck = +values.neckCm, hip = +values.hipCm;
  const circumference = values.sex === "female" ? waist + hip - neck : waist - neck;
  if (!(height > 0) || !(circumference > 0)) throw new Error("Check the measurements: the circumference difference must be positive.");
  const density = values.sex === "female" ? 1.29579 - .35004 * Math.log10(circumference) + .221 * Math.log10(height) : 1.0324 - .19077 * Math.log10(circumference) + .15456 * Math.log10(height);
  const fat = 495 / density - 450;
  if (!Number.isFinite(fat) || fat < 0 || fat > 100) throw new Error("These measurements do not give a plausible percentage. Check the tape positions and units.");
  return Number(fat.toFixed(1));
}
