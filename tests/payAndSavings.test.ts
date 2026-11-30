import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calculateGrossPay, calculatePayFromAnnual, projectSavings } from "../src/lib/payAndSavings";

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) <= Math.max(1e-8, Math.abs(expected) * 1e-12), `${actual} differs from ${expected}`);

test("hourly pay converts using paid weeks and twelve monthly averages", () => {
  const result = calculateGrossPay(20, 35, 50);
  assert.equal(result.weeklySalary, 700);
  assert.equal(result.annualSalary, 35000);
  close(result.monthlySalary, 35000 / 12);
  assert.notEqual(result.monthlySalary, result.weeklySalary * 4);
  assert.equal(calculateGrossPay(12.5, 20, 52).annualSalary, 13000);
});

test("annual conversion round-trips fractional hours without premature rounding", () => {
  const pay = calculatePayFromAnnual(32500, 39, 52);
  close(pay.hourlyRate, 32500 / 2028);
  close(calculateGrossPay(pay.hourlyRate, 39, 52).annualSalary, 32500);
  assert.equal(calculatePayFromAnnual(52000, 40, 52).hourlyRate, 25);
  assert.equal(calculatePayFromAnnual(0, 37.5, 52).hourlyRate, 0);
});

test("pay models reject missing divisors and non-finite inputs", () => {
  for (const hours of [0, -1, NaN, Infinity, 169]) assert.throws(() => calculatePayFromAnnual(32500, hours, 52), RangeError);
  for (const weeks of [0, -1, NaN, Infinity, 53]) assert.throws(() => calculateGrossPay(15, 40, weeks), RangeError);
  assert.throws(() => calculateGrossPay(-1, 40, 52), RangeError);
  assert.throws(() => calculatePayFromAnnual(Infinity, 40, 52), RangeError);
});

test("AER compounds to the stated annual return without dividing it by twelve", () => {
  close(projectSavings(1000, 0, 5, 1, "aer").finalBalance, 1050);
  close(projectSavings(1000, 0, 5, 2, "aer").finalBalance, 1102.5);
  assert.ok(projectSavings(1000, 0, 5, 1, "nominal").finalBalance > 1050);
});

test("monthly savings matches the annuity formula and reconciles every annual row", () => {
  const result = projectSavings(1000, 100, 3, 5);
  const i = 0.03 / 12;
  const expected = 1000 * (1 + i) ** 60 + 100 * ((1 + i) ** 60 - 1) / i;
  close(result.finalBalance, expected);
  assert.equal(result.totalDeposits, 7000);
  assert.equal(result.schedule.length, 6);
  for (const row of result.schedule) close(row.balance, row.deposits + row.interest);
  close(result.schedule[5].balance, result.finalBalance);
  // A month-end deposit earns nothing during the month in which it is added.
  close(projectSavings(0, 100, 12, 1).finalBalance, 100 * (1.01 ** 12 - 1) / 0.01);
});

test("zero interest and zero deposits have no artificial growth", () => {
  assert.equal(projectSavings(1000, 100, 0, 5).finalBalance, 7000);
  assert.equal(projectSavings(1000, 100, 0, 5, "aer").totalInterest, 0);
  assert.equal(projectSavings(0, 0, 5, 60, "aer").finalBalance, 0);
});

test("savings validates time bounds and preserves tiny AER rates", () => {
  for (const years of [0, 1.5, 61, NaN, Infinity]) assert.throws(() => projectSavings(1000, 100, 3, years), RangeError);
  for (const rate of [-1, 51, NaN, Infinity]) assert.throws(() => projectSavings(1000, 100, rate, 5), RangeError);
  assert.throws(() => projectSavings(-1, 100, 3, 5), RangeError);
  assert.ok(projectSavings(1e12, 0, 0.000001, 1, "aer").finalBalance > 1e12);
});
