export const MAX_EVERYDAY_AMOUNT = 1_000_000_000_000;

function validateAmountAndRate(amount: number, rate: number) {
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_EVERYDAY_AMOUNT) {
    throw new RangeError("Enter an amount between 0 and 1 trillion.");
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    throw new RangeError("Enter a rate between 0% and 100%.");
  }
}

export function calculateVatSummary(amount: number, ratePercent: number, mode: "add" | "remove") {
  validateAmountAndRate(amount, ratePercent);
  if (mode !== "add" && mode !== "remove") throw new RangeError("Choose Add VAT or Remove VAT.");
  const rate = ratePercent / 100;
  const netAmount = mode === "remove" ? amount / (1 + rate) : amount;
  const grossAmount = mode === "remove" ? amount : amount * (1 + rate);
  const vatAmount = grossAmount - netAmount;
  return { netAmount, vatAmount, grossAmount };
}

export function calculateTipSummary(bill: number, tipPercent: number, people: number) {
  validateAmountAndRate(bill, tipPercent);
  if (!Number.isSafeInteger(people) || people < 1) throw new RangeError("Enter a whole number of people, at least 1.");
  const tipAmount = bill * (tipPercent / 100);
  const totalBill = bill + tipAmount;
  return { billAmount: bill, tipAmount, totalBill, amountPerPerson: totalBill / people };
}
