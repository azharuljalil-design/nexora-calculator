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
