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
  const amountPence = BigInt(Math.round(amount * 100));
  const rateBasisPoints = BigInt(Math.round(ratePercent * 100));
  const divisor = mode === "remove" ? 10_000n + rateBasisPoints : 10_000n;
  const numerator = amountPence * rateBasisPoints;
  // Round the VAT once, with exact half-penny ties rounded up.
  const vatPence = (2n * numerator + divisor) / (2n * divisor);
  const netPence = mode === "remove" ? amountPence - vatPence : amountPence;
  return {
    netAmount: Number(netPence) / 100,
    vatAmount: Number(vatPence) / 100,
    grossAmount: Number(netPence + vatPence) / 100
  };
}

export function calculateTipSummary(bill: number, tipPercent: number, people: number) {
  validateAmountAndRate(bill, tipPercent);
  if (!Number.isSafeInteger(people) || people < 1) throw new RangeError("Enter a whole number of people, at least 1.");
  const tipAmount = bill * (tipPercent / 100);
  const totalBill = bill + tipAmount;
  return { billAmount: bill, tipAmount, totalBill, amountPerPerson: totalBill / people };
}
