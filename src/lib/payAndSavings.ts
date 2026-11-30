export type SavingsRateType = "nominal" | "aer";

export function calculateGrossPay(hourlyRate: number, hoursPerWeek: number, weeksPerYear: number) {
  if (!Number.isFinite(hourlyRate) || hourlyRate < 0 || hourlyRate > 1e12) throw new RangeError("Enter a valid non-negative pay amount.");
  if (!Number.isFinite(hoursPerWeek) || hoursPerWeek < 1 || hoursPerWeek > 168) throw new RangeError("Enter weekly hours between 1 and 168.");
  if (!Number.isFinite(weeksPerYear) || weeksPerYear < 1 || weeksPerYear > 52) throw new RangeError("Enter paid weeks between 1 and 52.");
  const weeklySalary = hourlyRate * hoursPerWeek;
  const annualSalary = weeklySalary * weeksPerYear;
  return { hourlyRate, weeklySalary, monthlySalary: annualSalary / 12, annualSalary, annualHours: hoursPerWeek * weeksPerYear };
}

export function calculatePayFromAnnual(annualSalary: number, hoursPerWeek: number, weeksPerYear: number) {
  if (!Number.isFinite(annualSalary) || annualSalary < 0 || annualSalary > 1e12) throw new RangeError("Enter a valid non-negative annual salary.");
  const schedule = calculateGrossPay(0, hoursPerWeek, weeksPerYear);
  return calculateGrossPay(annualSalary / schedule.annualHours, hoursPerWeek, weeksPerYear);
}

export function projectSavings(start: number, monthlyDeposit: number, annualRate: number, years: number, rateType: SavingsRateType = "nominal") {
  for (const amount of [start, monthlyDeposit]) {
    if (!Number.isFinite(amount) || amount < 0 || amount > 1e12) throw new RangeError("Enter savings amounts between 0 and 1 trillion.");
  }
  if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 50) throw new RangeError("Enter an annual rate between 0% and 50%.");
  if (!Number.isInteger(years) || years < 1 || years > 60) throw new RangeError("Enter a whole number of years from 1 to 60.");
  if (rateType !== "nominal" && rateType !== "aer") throw new RangeError("Choose nominal annual rate or AER.");
  const monthlyRate = rateType === "aer" ? Math.expm1(Math.log1p(annualRate / 100) / 12) : annualRate / 100 / 12;
  let balance = start;
  const schedule = [{ year: 0, deposits: start, interest: 0, balance: start }];
  for (let month = 1; month <= years * 12; month++) {
    balance = balance * (1 + monthlyRate) + monthlyDeposit;
    if (month % 12 === 0) {
      const deposits = start + monthlyDeposit * month;
      schedule.push({ year: month / 12, deposits, interest: Math.max(0, balance - deposits), balance });
    }
  }
  const totalDeposits = start + monthlyDeposit * years * 12;
  return { finalBalance: balance, totalDeposits, totalInterest: Math.max(0, balance - totalDeposits), schedule };
}
