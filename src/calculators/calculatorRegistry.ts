import { phaseFourCalculators } from "./phaseFourCalculators";
import { phaseThreeCalculators } from "./phaseThreeCalculators";
import { phaseTwoCalculators } from "./phaseTwoCalculators";
import { calculateGrossPay, calculatePayFromAnnual, projectSavings } from "@/lib/payAndSavings";
import { applyPhaseOneAudit } from "./phaseOneAudit";
import { calculateIncomeTax, TAX_YEAR, REGIONS, type TaxRegion, type IncomePeriod } from "@/lib/incomeTax";
import { calculateInvestment } from "@/lib/investment";
import { calculateLoanAmortization } from "@/lib/loanAmortization";
import { calculateVatSummary, calculateTipSummary, MAX_EVERYDAY_AMOUNT } from "@/lib/everydayMoney";
import type { CalculatorConfig, CalculatorResultShape } from "@/types/calculatorTypes";
import { formatCurrency, formatInteger, formatNumber } from "@/lib/format";
import { convertCurrency, convertUnit, unitOptions, type CurrencyCode, type UnitCategory } from "@/lib/conversions";
import { evaluateExpression } from "@/lib/mathExpression";
import { buildAmortizationSchedule, normalizeCalendarDate } from "@/lib/amortization";
import { FINANCIAL_INPUT_TOO_LARGE_MESSAGE, LOAN_PAYMENT_INVALID_MESSAGE, calculateCompoundInterestSummary, calculateMonthlyPayment } from "@/lib/financialMath";

export const calculatorRegistry: CalculatorConfig[] = [
  {
    name: "Percentage Calculator",
    slug: "percentage-calculator",
    category: "Math Calculators",
    description:
      "Calculate a percentage-based value from your inputs for discounts, increases, rates, marks, and everyday maths estimates.",
    inputs: [
      {
        name: "number",
        label: "Number",
        type: "number",
        required: true,
        min: 0,
        helperText: "Enter the base value the percentage should be calculated from."
      },
      {
        name: "percentage",
        label: "Percentage (%)",
        type: "number",
        required: true,
        min: 0,
        max: 100,
        helperText: "Enter the percentage as a percent value (for example, 18 for 18%)."
      }
    ],
    calculate: (values) => {
      const number = Number(values.number) || 0;
      const percentage = Number(values.percentage) || 0;
      const result = number * (percentage / 100);
      return {
        percentage_value: Number.isFinite(result)
          ? Number(result.toFixed(2))
          : 0
      };
    },
    resultLabels: {
      percentage_value: "Calculated percentage value"
    },
    relatedSlugs: ["unit-converter", "gpa-calculator", "grade-calculator"]
  },
  {
    name: "UK Mortgage Calculator",
    slug: "mortgage-calculator",
    category: "Financial Calculators",
    description: "Estimate fixed-rate mortgage repayments, deposit equivalents, LTV, payoff dates, optional overpayments, and ownership costs.",
    renderer: "mortgage",
    inputs: [
      {
        name: "currency", label: "Currency", type: "select", required: true, defaultValue: "GBP",
        options: [{ value: "GBP", label: "GBP (£)" }, { value: "EUR", label: "EUR (€)" }, { value: "USD", label: "USD ($)" }],
        helperText: "Currency changes display formatting only; it does not convert values."
      },
      { name: "homePrice", label: "Property price", type: "number", required: true, min: 0.01, step: 0.01, inputMode: "decimal", helperText: "The full property price in the selected currency." },
      {
        name: "depositMode", label: "Deposit mode", type: "select", required: true, defaultValue: "amount",
        options: [{ value: "amount", label: "Deposit amount" }, { value: "percentage", label: "Deposit percentage" }],
        helperText: "Choose whether to enter the deposit as money or as a percentage of the property price."
      },
      {
        name: "downPayment", label: "Deposit amount", type: "number", requiredWhen: (values) => values.depositMode !== "percentage",
        showWhen: (values) => values.depositMode !== "percentage", min: 0, step: 0.01, inputMode: "decimal",
        validate: (value, values) => Number(value) >= Number(values.homePrice) ? "Deposit must be less than the property price." : undefined,
        helperText: "The amount paid upfront; it is converted to an equivalent percentage."
      },
      {
        name: "depositPercentage", label: "Deposit percentage (%)", type: "number", requiredWhen: (values) => values.depositMode === "percentage",
        showWhen: (values) => values.depositMode === "percentage", min: 0, step: 0.01, inputMode: "decimal",
        validate: (value) => Number(value) >= 100 ? "Deposit percentage must be less than 100%." : undefined,
        helperText: "The percentage paid upfront; it is converted to an equivalent amount."
      },
      { name: "annualInterestRate", label: "Annual interest rate (%)", type: "number", required: true, min: 0, max: 30, step: 0.01, inputMode: "decimal", helperText: "The fixed nominal annual rate used for every scheduled payment." },
      {
        name: "loanTermYears", label: "Loan term (years)", type: "number", required: true, min: 1, max: 40, step: 1, inputMode: "numeric",
        validate: (value) => Number.isInteger(Number(value)) ? undefined : "Mortgage term must be a whole number of years.",
        helperText: "The repayment term, converted to monthly scheduled payments."
      },
      {
        name: "firstRepaymentDate", label: "First repayment date", type: "date", required: true,
        validate: (value) => normalizeCalendarDate(value) ? undefined : "Enter a valid repayment date in YYYY-MM-DD format.",
        helperText: "A calendar date; calculations do not apply a time or UTC timezone conversion."
      },
      {
        name: "monthlyOverpayment", label: "Monthly overpayment", type: "number", defaultValue: "0",
        min: 0, minError: "Monthly overpayment cannot be negative.", step: 0.01, inputMode: "decimal",
        helperText: "Optional. Added from payment 1 until the mortgage is repaid; the last payment is capped at the amount due."
      },
      {
        name: "oneTimeOverpayment", label: "One-time overpayment", type: "number", defaultValue: "0",
        min: 0, minError: "One-time overpayment cannot be negative.", step: 0.01, inputMode: "decimal",
        helperText: "Optional. Applied once to the first scheduled repayment on or after the selected date."
      },
      {
        name: "oneTimeOverpaymentDate", label: "One-time overpayment date", type: "date",
        showWhen: (values) => Number(values.oneTimeOverpayment) > 0,
        requiredWhen: (values) => Number(values.oneTimeOverpayment) > 0,
        requiredError: "Enter a one-time overpayment date.",
        validate: (value, values) => {
          if (!normalizeCalendarDate(value)) return "Enter a valid one-time overpayment date in YYYY-MM-DD format.";
          const firstDate = normalizeCalendarDate(values.firstRepaymentDate);
          if (firstDate && value < firstDate) return "One-time overpayment date cannot be before the first repayment date.";
          const homePrice = Number(values.homePrice);
          const deposit = values.depositMode === "percentage"
            ? homePrice * Number(values.depositPercentage) / 100
            : Number(values.downPayment);
          const original = buildAmortizationSchedule({
            principal: homePrice - deposit,
            annualInterestRate: Number(values.annualInterestRate),
            years: Number(values.loanTermYears),
            firstRepaymentDate: firstDate ?? ""
          });
          const originalFinalDate = original?.rows[original.rows.length - 1]?.paymentDate;
          return originalFinalDate && value > originalFinalDate
            ? "One-time overpayment date cannot be after the original final repayment date."
            : undefined;
        },
        helperText: "Calendar-only date. The overpayment is applied to the first repayment on or after this date, without timezone conversion."
      },
      { name: "annualPropertyTax", label: "Annual property tax", type: "number", min: 0, step: 0.01, helperText: "Optional. Divided by 12 for the monthly housing-cost estimate." },
      { name: "annualHomeInsurance", label: "Annual home insurance", type: "number", min: 0, step: 0.01, helperText: "Optional. Divided by 12 for the monthly housing-cost estimate." },
      { name: "monthlyHOA", label: "Monthly HOA/Service charge", type: "number", min: 0, step: 0.01, helperText: "Optional monthly association or service charge." }
    ],
    calculate: (values): CalculatorResultShape => {
      const firstRepaymentDate = normalizeCalendarDate(values.firstRepaymentDate);
      if (!firstRepaymentDate) return { validationError: "A valid first repayment date in YYYY-MM-DD format is required." };

      const currency = (values.currency as CurrencyCode) || "GBP";
      const homePrice = Number(values.homePrice) || 0;
      const depositMode = String(values.depositMode || "amount");
      const depositAmount = depositMode === "percentage"
        ? homePrice * (Number(values.depositPercentage) || 0) / 100
        : Number(values.downPayment) || 0;
      const depositPercentage = homePrice > 0 ? depositAmount / homePrice * 100 : 0;
      const mortgageAmount = homePrice - depositAmount;
      const years = Number(values.loanTermYears) || 0;
      const monthlyOverpayment = Number(values.monthlyOverpayment ?? 0);
      const oneTimeOverpayment = Number(values.oneTimeOverpayment ?? 0);
      if (!Number.isFinite(monthlyOverpayment) || monthlyOverpayment < 0) {
        return { validationError: "Monthly overpayment cannot be negative or non-finite." };
      }
      if (!Number.isFinite(oneTimeOverpayment) || oneTimeOverpayment < 0) {
        return { validationError: "One-time overpayment cannot be negative or non-finite." };
      }
      const originalSchedule = buildAmortizationSchedule({
        principal: mortgageAmount,
        annualInterestRate: Number(values.annualInterestRate) || 0,
        years,
        firstRepaymentDate
      });
      if (!originalSchedule) return { validationError: LOAN_PAYMENT_INVALID_MESSAGE };
      const originalFinalRow = originalSchedule.rows[originalSchedule.rows.length - 1];
      if (!originalFinalRow) return { validationError: LOAN_PAYMENT_INVALID_MESSAGE };
      const oneTimeDate = oneTimeOverpayment > 0 ? normalizeCalendarDate(values.oneTimeOverpaymentDate) : null;
      if (oneTimeOverpayment > 0 && !oneTimeDate) return { validationError: "Enter a one-time overpayment date." };
      if (oneTimeDate && oneTimeDate < firstRepaymentDate) return { validationError: "One-time overpayment date cannot be before the first repayment date." };
      if (oneTimeDate && oneTimeDate > originalFinalRow.paymentDate) return { validationError: "One-time overpayment date cannot be after the original final repayment date." };
      const revisedSchedule = buildAmortizationSchedule({
        principal: mortgageAmount,
        annualInterestRate: Number(values.annualInterestRate) || 0,
        years,
        firstRepaymentDate,
        monthlyOverpayment,
        oneTimeOverpayment,
        oneTimeOverpaymentDate: oneTimeDate ?? undefined
      });
      if (!revisedSchedule) return { validationError: LOAN_PAYMENT_INVALID_MESSAGE };

      const monthlyPropertyTax = (Number(values.annualPropertyTax) || 0) / 12;
      const monthlyInsurance = (Number(values.annualHomeInsurance) || 0) / 12;
      const monthlyHOA = Number(values.monthlyHOA) || 0;
      const revisedFinalRow = revisedSchedule.rows[revisedSchedule.rows.length - 1];
      if (!revisedFinalRow) return { validationError: LOAN_PAYMENT_INVALID_MESSAGE };
      const paymentsSaved = Math.max(originalSchedule.rows.length - revisedSchedule.rows.length, 0);
      const interestSaved = Math.max(originalSchedule.totalInterest - revisedSchedule.totalInterest, 0);
      const savedYears = Math.floor(paymentsSaved / 12);
      const savedMonths = paymentsSaved % 12;
      return {
        propertyPrice: formatCurrency(homePrice, currency),
        depositAmount: formatCurrency(depositAmount, currency),
        depositPercentage: `${depositPercentage.toFixed(2)}%`,
        mortgageAmount: formatCurrency(mortgageAmount, currency),
        loanToValue: `${(mortgageAmount / homePrice * 100).toFixed(2)}%`,
        monthlyPrincipalAndInterest: formatCurrency(originalSchedule.monthlyPayment, currency),
        totalMonthlyPayment: formatCurrency(originalSchedule.monthlyPayment + monthlyPropertyTax + monthlyInsurance + monthlyHOA, currency),
        totalLoanPayment: formatCurrency(originalSchedule.totalRepayments, currency),
        totalInterestPaid: formatCurrency(originalSchedule.totalInterest, currency),
        firstRepaymentDate,
        finalRepaymentDate: originalFinalRow.paymentDate,
        overpaymentComparison: monthlyOverpayment === 0 && oneTimeOverpayment === 0
          ? "No overpayment scenario entered; savings are zero."
          : "Original schedule compared with the overpayment schedule",
        comparisonMonthlyOverpayment: formatCurrency(monthlyOverpayment, currency),
        comparisonOneTimeOverpayment: formatCurrency(oneTimeOverpayment, currency),
        originalPayoffDate: originalFinalRow.paymentDate,
        revisedPayoffDate: revisedFinalRow.paymentDate,
        originalTotalRepayments: formatCurrency(originalSchedule.totalRepayments, currency),
        revisedTotalRepayments: formatCurrency(revisedSchedule.totalRepayments, currency),
        originalTotalInterest: formatCurrency(originalSchedule.totalInterest, currency),
        revisedTotalInterest: formatCurrency(revisedSchedule.totalInterest, currency),
        interestSaved: formatCurrency(interestSaved, currency),
        monthlyPaymentsSaved: paymentsSaved,
        repaymentTimeSaved: `${savedYears} ${savedYears === 1 ? "year" : "years"} and ${savedMonths} ${savedMonths === 1 ? "month" : "months"}`,
        mortgageScenarios: {
          currency,
          hasOverpayment: monthlyOverpayment > 0 || oneTimeOverpayment > 0,
          monthlyOverpayment,
          oneTimeOverpayment,
          assumptions: {
            propertyPrice: homePrice,
            depositAmount,
            depositPercentage,
            mortgageAmount,
            ltv: homePrice > 0 ? mortgageAmount / homePrice * 100 : 0,
            annualInterestRate: Number(values.annualInterestRate) || 0,
            termYears: years,
            firstRepaymentDate,
            monthlyOverpayment,
            oneTimeOverpayment,
            oneTimeOverpaymentDate: oneTimeDate,
            annualPropertyTax: Number(values.annualPropertyTax) || 0,
            annualHomeInsurance: Number(values.annualHomeInsurance) || 0,
            monthlyHOA
          },
          original: originalSchedule,
          revised: revisedSchedule,
          comparison: {
            regularPayment: originalSchedule.monthlyPayment,
            originalPayments: originalSchedule.rows.length,
            revisedPayments: revisedSchedule.rows.length,
            originalPayoffDate: originalFinalRow.paymentDate,
            revisedPayoffDate: revisedFinalRow.paymentDate,
            originalTotalRepayments: originalSchedule.totalRepayments,
            revisedTotalRepayments: revisedSchedule.totalRepayments,
            originalTotalInterest: originalSchedule.totalInterest,
            revisedTotalInterest: revisedSchedule.totalInterest,
            interestSaved,
            paymentsSaved,
            repaymentTimeSaved: `${savedYears} ${savedYears === 1 ? "year" : "years"} and ${savedMonths} ${savedMonths === 1 ? "month" : "months"}`
          }
        }
      };
    },
    resultLabels: {
      propertyPrice: "Property price", depositAmount: "Deposit amount", depositPercentage: "Deposit percentage",
      mortgageAmount: "Mortgage amount", loanToValue: "Loan-to-value (mortgage amount as a percentage of property price)",
      monthlyPrincipalAndInterest: "Monthly mortgage repayment", totalMonthlyPayment: "Estimated total monthly housing cost",
      totalLoanPayment: "Total mortgage repayments (ownership costs excluded)", totalInterestPaid: "Total interest (ownership costs excluded)",
      firstRepaymentDate: "First repayment date", finalRepaymentDate: "Estimated final repayment date", validationError: "Validation error",
      overpaymentComparison: "Scenario", comparisonMonthlyOverpayment: "Monthly overpayment",
      comparisonOneTimeOverpayment: "One-time overpayment", originalPayoffDate: "Original payoff date",
      revisedPayoffDate: "Revised payoff date", originalTotalRepayments: "Original total mortgage repayments",
      revisedTotalRepayments: "Revised total mortgage repayments", originalTotalInterest: "Original total interest",
      revisedTotalInterest: "Revised total interest", interestSaved: "Interest saved",
      monthlyPaymentsSaved: "Monthly payments saved", repaymentTimeSaved: "Repayment time saved"
    },
    relatedSlugs: ["loan-calculator", "amortization-calculator", "compound-interest-calculator"]
  },
  {
    name: "Loan Calculator",
    slug: "loan-calculator",
    category: "Financial Calculators",
    description:
      "Estimate monthly repayments, total repayment and total interest from your loan amount, annual interest rate and repayment term.",
    renderer: "loan",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      {
        name: "loanAmount",
        label: "Loan amount",
        type: "number",
        required: true,
        min: 0.01,
        minError: "Enter a loan amount greater than zero.",
        helperText: "Principal borrowed or financed, before any lender fees unless you add them manually."
      },
      {
        name: "annualInterestRate",
        label: "Annual interest rate (%)",
        type: "number",
        required: true,
        min: 0,
        helperText: "Enter the annual interest rate; zero is accepted."
      },
      {
        name: "loanTermYears",
        label: "Loan term (years)",
        type: "number",
        required: true,
        min: 1,
        helperText: "Repayment term in years; payments are assumed to be monthly and on time."
      }
    ],
    calculate: (values) => {
      const currency = (values.currency as "GBP" | "EUR" | "USD") || "GBP";
      const loanAmount = Number(values.loanAmount) || 0;
      const annualRate = Number(values.annualInterestRate) || 0;
      const years = Number(values.loanTermYears) || 0;
      const months = years * 12;
      const monthlyPayment = calculateMonthlyPayment({
        principal: loanAmount,
        annualInterestRate: annualRate,
        years
      });

      if (monthlyPayment === null) {
        return {
          monthlyPayment: LOAN_PAYMENT_INVALID_MESSAGE,
          totalPayment: LOAN_PAYMENT_INVALID_MESSAGE,
          totalInterest: LOAN_PAYMENT_INVALID_MESSAGE
        };
      }

      const totalPayment = monthlyPayment * months;
      const totalInterest = totalPayment - loanAmount;

      return {
        monthlyPayment: formatCurrency(monthlyPayment, currency),
        totalPayment: formatCurrency(totalPayment, currency),
        totalInterest: formatCurrency(totalInterest, currency)
      };
    },
    resultLabels: {
      monthlyPayment: "Monthly repayment",
      totalPayment: "Total repayment",
      totalInterest: "Total interest"
    },
    relatedSlugs: ["mortgage-calculator", "compound-interest-calculator"]
  },
  {
    name: "BMI Calculator",
    slug: "bmi-calculator",
    category: "Health Calculators",
    description:
      "Calculate your Body Mass Index using metric or imperial units and see the weight category.",
    inputs: [
      {
        name: "unitSystem",
        label: "Unit system",
        type: "select",
        required: true,
        options: [
          { value: "metric", label: "Metric (cm, kg)" },
          { value: "imperial", label: "Imperial (ft/in, lbs)" }
        ]
      },
      {
        name: "heightCm",
        label: "Height (cm)",
        type: "number",
        required: false,
        min: 0,
        helperText: "Used in metric mode."
      },
      {
        name: "weightKg",
        label: "Weight (kg)",
        type: "number",
        required: false,
        min: 0,
        helperText: "Used in metric mode."
      },
      {
        name: "heightFeet",
        label: "Height (feet)",
        type: "number",
        required: false,
        min: 0,
        helperText: "Used in imperial mode."
      },
      {
        name: "heightInches",
        label: "Height (inches)",
        type: "number",
        required: false,
        min: 0,
        helperText: "Used in imperial mode."
      },
      {
        name: "weightLbs",
        label: "Weight (lbs)",
        type: "number",
        required: false,
        min: 0,
        helperText: "Used in imperial mode."
      }
    ],
    calculate: (values) => {
      const system = (values.unitSystem as string) || "metric";

      let bmi = 0;
      if (system === "metric") {
        const heightCm = Number(values.heightCm);
        const weightKg = Number(values.weightKg);
        if (!heightCm || !weightKg) {
          return {
            bmi: "Enter height and weight in cm/kg.",
            category: "—"
          };
        }
        const heightM = heightCm / 100;
        bmi = weightKg / (heightM * heightM);
      } else {
        const heightFeet = Number(values.heightFeet);
        const heightInches = Number(values.heightInches);
        const weightLbs = Number(values.weightLbs);
        const totalInches =
          heightFeet * 12 + (Number.isFinite(heightInches) ? heightInches : 0);
        if (!totalInches || !weightLbs) {
          return {
            bmi: "Enter height and weight in ft/in and lbs.",
            category: "—"
          };
        }
        bmi = (weightLbs / (totalInches * totalInches)) * 703;
      }

      const rounded = Number(formatNumber(bmi, 1));

      let category = "Normal weight";
      if (bmi < 18.5) category = "Underweight";
      else if (bmi >= 18.5 && bmi < 25) category = "Normal weight";
      else if (bmi >= 25 && bmi < 30) category = "Overweight";
      else if (bmi >= 30) category = "Obese";

      return {
        bmi: rounded,
        category
      };
    },
    resultLabels: {
      bmi: "BMI",
      category: "Category"
    },
    relatedSlugs: []
  },
  {
    name: "Age Calculator",
    slug: "age-calculator",
    category: "Date and Time Calculators",
    description:
      "Work out your age or someone else's age in years, months, days, and totals.",
    inputs: [
      {
        name: "birthDate",
        label: "Date of birth",
        type: "date",
        required: true
      },
      {
        name: "targetDate",
        label: "Target date (optional)",
        type: "date",
        required: false,
        helperText: "Defaults to today if left empty."
      }
    ],
    calculate: (values) => {
      const birthStr = values.birthDate as string;
      const targetStr = (values.targetDate as string) || "";
      if (!birthStr) {
        return {
          years: "Enter a date of birth.",
          months: "—",
          days: "—",
          totalMonths: "—",
          totalWeeks: "—",
          totalDays: "—"
        };
      }

      const birthDate = new Date(birthStr);
      const targetDate = targetStr ? new Date(targetStr) : new Date();

      if (targetDate < birthDate) {
        return {
          years: "Target date cannot be before date of birth.",
          months: "—",
          days: "—",
          totalMonths: "—",
          totalWeeks: "—",
          totalDays: "—"
        };
      }

      const diffMs = targetDate.getTime() - birthDate.getTime();
      const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const totalWeeks = Math.floor(totalDays / 7);

      let years = targetDate.getFullYear() - birthDate.getFullYear();
      let months = targetDate.getMonth() - birthDate.getMonth();
      let days = targetDate.getDate() - birthDate.getDate();

      if (days < 0) {
        const prevMonth = new Date(
          targetDate.getFullYear(),
          targetDate.getMonth(),
          0
        );
        days += prevMonth.getDate();
        months -= 1;
      }

      if (months < 0) {
        months += 12;
        years -= 1;
      }

      const totalMonths = years * 12 + months;

      return {
        years,
        months,
        days,
        totalMonths,
        totalWeeks,
        totalDays
      };
    },
    resultLabels: {
      years: "Years",
      months: "Months (remaining)",
      days: "Days (remaining)",
      totalMonths: "Total months",
      totalWeeks: "Total weeks",
      totalDays: "Total days"
    },
    relatedSlugs: []
  },
  {
    name: "Compound Interest Calculator",
    slug: "compound-interest-calculator",
    category: "Financial Calculators",
    description:
      "Estimate compound growth from a starting amount, monthly contributions, assumed rate, time period, and compounding frequency.",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      {
        name: "initialInvestment",
        label: "Initial investment",
        type: "number",
        required: true,
        min: 0,
        helperText: "Starting principal for this mathematical projection; enter 0 if you only want to model monthly contributions."
      },
      {
        name: "monthlyContribution",
        label: "Monthly contribution",
        type: "number",
        required: true,
        min: 0,
        helperText: "Amount assumed to be added at the end of each month; withdrawals are not modeled."
      },
      {
        name: "annualInterestRate",
        label: "Annual interest/return rate (%)",
        type: "number",
        required: true,
        min: 0,
        helperText: "User-entered assumption only; actual savings rates or investment returns are not guaranteed."
      },
      {
        name: "years",
        label: "Time period (years)",
        type: "number",
        required: true,
        min: 1,
        helperText: "Length of the projection in years."
      },
      {
        name: "compoundsPerYear",
        label: "Compounding frequency",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "Annually" },
          { value: "4", label: "Quarterly" },
          { value: "12", label: "Monthly" },
          { value: "365", label: "Daily" }
        ],
        helperText: "How often the starting principal compounds; monthly contributions are modeled with monthly growth."
      }
    ],
    calculate: (values) => {
      const currency = (values.currency as "GBP" | "EUR" | "USD") || "GBP";
      const initialInvestment = Number(values.initialInvestment);
      const monthlyContribution = Number(values.monthlyContribution);
      const annualRate = Number(values.annualInterestRate);
      const years = Number(values.years);
      const compoundsPerYear = Number(values.compoundsPerYear) || 1;

      const summary = calculateCompoundInterestSummary({
        initialInvestment,
        monthlyContribution,
        annualInterestRate: annualRate,
        years,
        compoundsPerYear
      });

      if (summary === null) {
        return {
          finalBalance: FINANCIAL_INPUT_TOO_LARGE_MESSAGE,
          totalContributions: FINANCIAL_INPUT_TOO_LARGE_MESSAGE,
          totalInterestEarned: FINANCIAL_INPUT_TOO_LARGE_MESSAGE
        };
      }

      const { finalBalance, totalContributions, totalInterestEarned } = summary;

      return {
        finalBalance: formatCurrency(finalBalance, currency),
        totalContributions: formatCurrency(totalContributions, currency),
        totalInterestEarned: formatCurrency(totalInterestEarned, currency)
      };
    },
    resultLabels: {
      finalBalance: "Estimated final balance",
      totalContributions: "Total contributions",
      totalInterestEarned: "Estimated interest/growth"
    },
    relatedSlugs: ["loan-calculator", "mortgage-calculator"]
  },
  {
    name: "UK VAT Calculator",
    slug: "vat-calculator",
    category: "Financial Calculators",
    description: "Add or remove VAT using UK 20%, 5% and 0% presets or a custom rate. See net, VAT and gross amounts with a visual breakdown.",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "GBP",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" }
        ],
        helperText: "Choose display currency only; VAT rules and rates still depend on your country, product, or service."
      },
      {
        name: "amount",
        label: "Amount",
        helperText: "Enter a net price to add VAT, or a VAT-inclusive gross price to remove VAT.",
        type: "number",
        required: true,
        min: 0,
        max: MAX_EVERYDAY_AMOUNT,
        step: 0.01,
        inputMode: "decimal"
      },
      {
        name: "vatRate",
        label: "VAT rate",
        type: "select",
        required: true,
        defaultValue: "20",
        options: [
          { value: "5", label: "5% (reduced rate)" },
          { value: "0", label: "0% (zero rate)" },
          { value: "20", label: "20% (standard rate)" },
          { value: "custom", label: "Custom" }
        ]
      },
      {
        name: "customVatRate",
        label: "Custom VAT rate (%)",
        type: "number",
        min: 0,
        max: 100,
        step: 0.01,
        showWhen: (values) => values.vatRate === "custom",
        requiredWhen: (values) => values.vatRate === "custom",
        helperText: "Enter the exact VAT rate you want to estimate. Rates vary by country and item type."
      },
      {
        name: "mode",
        label: "VAT operation",
        type: "select",
        helperText: "Add VAT to a net price or extract VAT from an inclusive gross price.",
        required: true,
        defaultValue: "add",
        options: [
          { value: "add", label: "Add VAT" },
          { value: "remove", label: "Remove VAT" }
        ]
      }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "GBP";
      const amount = Number(values.amount) || 0;
      const mode = values.mode === "remove" ? "remove" : "add";

      const vatRateSelection = (values.vatRate as string) || "20";
      const ratePercent =
        vatRateSelection === "custom"
          ? Number(values.customVatRate) || 0
          : Number(vatRateSelection) || 0;
      const { netAmount, vatAmount, grossAmount } = calculateVatSummary(amount, ratePercent, mode);

      return {
        netAmount: formatCurrency(netAmount, currency),
        vatAmount: formatCurrency(vatAmount, currency),
        grossAmount: formatCurrency(grossAmount, currency)
      };
    },
    resultLabels: {
      netAmount: "Net amount",
      vatAmount: "VAT amount",
      grossAmount: "Gross amount"
    },
    relatedSlugs: ["percentage-calculator", "tip-calculator"]
  },
  {
    name: "Sales Tax Calculator",
    slug: "sales-tax-calculator",
    category: "Financial Calculators",
    description: "Calculate sales tax for purchases in the USA.",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "USD",
        options: [{ value: "USD", label: "USD ($)" }],
        helperText: "US sales tax is typically calculated in USD."
      },
      {
        name: "amount",
        label: "Amount",
        type: "number",
        required: true,
        min: 0
      },
      {
        name: "taxRate",
        label: "Tax rate (%)",
        type: "number",
        required: true,
        min: 0,
        max: 20,
        step: 0.01,
        helperText:
          "Enter your combined state/local sales tax rate manually, e.g. 8.25."
      }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "USD";
      const amount = Number(values.amount) || 0;
      const taxRate = Number(values.taxRate) || 0;
      const taxAmount = amount * (taxRate / 100);
      const totalAmount = amount + taxAmount;
      return {
        taxAmount: formatCurrency(taxAmount, currency),
        totalAmount: formatCurrency(totalAmount, currency)
      };
    },
    resultLabels: {
      taxAmount: "Tax amount",
      totalAmount: "Total amount"
    },
    relatedSlugs: ["vat-calculator", "mortgage-calculator"]
  },
  {
    name: "Salary Take-Home Estimate Calculator",
    slug: "salary-calculator",
    category: "Financial Calculators",
    description: "Estimate take-home pay from gross salary using the effective rate you enter.",
    inputs: [
      {
        name: "country",
        label: "Country/Region",
        type: "select",
        required: true,
        defaultValue: "UK",
        options: [
          { value: "UK", label: "United Kingdom" },
          { value: "EU", label: "Europe" },
          { value: "USA", label: "United States" }
        ]
      },
      {
        name: "grossSalary",
        label: "Gross salary (annual)",
        type: "number",
        required: true,
        min: 0
      },
      {
        name: "taxRate",
        label: "Tax rate (%)",
        type: "number",
        required: true,
        min: 0,
        max: 60,
        step: 0.01,
        helperText:
          "Enter your own effective deduction rate. This does not automatically calculate PAYE, National Insurance, pensions, student loans, benefits, or allowances."
      }
    ],
    calculate: (values) => {
      const country = (values.country as string) || "UK";
      const currency: CurrencyCode =
        country === "USA" ? "USD" : country === "EU" ? "EUR" : "GBP";

      const grossSalary = Number(values.grossSalary) || 0;
      const taxRate = Number(values.taxRate) || 0;
      const taxAmount = grossSalary * (taxRate / 100);
      const netSalary = grossSalary - taxAmount;

      return {
        taxAmount: formatCurrency(taxAmount, currency),
        netSalary: formatCurrency(netSalary, currency)
      };
    },
    resultLabels: {
      taxAmount: "Estimated tax",
      netSalary: "Estimated take-home pay"
    },
    relatedSlugs: ["vat-calculator", "mortgage-calculator", "loan-calculator"]
  },
  {
    name: "Currency Converter",
    slug: "currency-converter",
    category: "Conversion Calculators",
    description: "Convert between currencies like GBP, EUR, and USD.",
    inputs: [
      {
        name: "amount",
        label: "Amount",
        type: "number",
        required: true,
        min: 0
      },
      {
        name: "fromCurrency",
        label: "From",
        type: "select",
        required: true,
        defaultValue: "GBP",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      {
        name: "toCurrency",
        label: "To",
        type: "select",
        required: true,
        defaultValue: "USD",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      }
    ],
    calculate: (values) => {
      const amount = Number(values.amount) || 0;
      const from = (values.fromCurrency as CurrencyCode) || "GBP";
      const to = (values.toCurrency as CurrencyCode) || "USD";

      const converted = convertCurrency(amount, from, to);
      return {
        convertedAmount: Number.isFinite(converted)
          ? formatCurrency(converted, to)
          : "Rate unavailable"
      };
    },
    resultLabels: {
      convertedAmount: "Converted amount"
    },
    relatedSlugs: ["unit-converter"]
  },
  {
    name: "Unit Converter",
    slug: "unit-converter",
    category: "Conversion Calculators",
    description: "Convert between supported length, weight, and temperature units using fixed factors for everyday use.",
    inputs: [
      {
        name: "value",
        label: "Value to convert",
        type: "number",
        required: true,
        helperText: "Enter the number to convert. Negative values are mainly useful for temperature."
      },
      {
        name: "category",
        label: "Supported unit category",
        type: "select",
        required: true,
        defaultValue: "length",
        options: [
          { value: "length", label: "Length" },
          { value: "weight", label: "Weight" },
          { value: "temperature", label: "Temperature" }
        ]
      },
      {
        name: "fromUnit",
        label: "Convert from",
        type: "select",
        required: true,
        defaultValue: "meters",
        options: (values) => {
          const category = (values.category as UnitCategory) || "length";
          return unitOptions[category];
        }
      },
      {
        name: "toUnit",
        label: "Convert to",
        type: "select",
        required: true,
        defaultValue: "kilometers",
        options: (values) => {
          const category = (values.category as UnitCategory) || "length";
          return unitOptions[category];
        }
      }
    ],
    calculate: (values) => {
      const category = (values.category as UnitCategory) || "length";
      const value = Number(values.value);
      const fromUnit = String(values.fromUnit || "");
      const toUnit = String(values.toUnit || "");

      if (!fromUnit || !toUnit) {
        return { convertedValue: "Select units to convert." };
      }

      const converted = convertUnit(category, value, fromUnit, toUnit);
      return {
        convertedValue: Number.isFinite(converted)
          ? Number(formatNumber(converted, 4))
          : "Invalid conversion"
      };
    },
    resultLabels: {
      convertedValue: "Converted value (rounded)"
    },
    relatedSlugs: ["percentage-calculator", "pounds-kilograms-converter", "miles-kilometers-converter"]
  },
  {
    name: "BMR Calculator",
    slug: "bmr-calculator",
    category: "Health Calculators",
    description:
      "Estimate Basal Metabolic Rate (BMR) using the Mifflin–St Jeor equation.",
    inputs: [
      { name: "age", label: "Age", type: "number", required: true, min: 10, max: 120, helperText: "Used by the estimate formula; not a medical measurement." },
      {
        name: "sex",
        label: "Sex",
        type: "select",
        required: true,
        defaultValue: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" }
        ]
      },
      { name: "heightCm", label: "Height (cm)", type: "number", required: true, min: 50, max: 250, helperText: "Enter centimetres; formula accuracy depends on your inputs." },
      { name: "weightKg", label: "Weight (kg)", type: "number", required: true, min: 20, max: 350, helperText: "Enter kilograms; body composition is not directly measured." }
    ],
    calculate: (values) => {
      const age = Number(values.age) || 0;
      const sex = String(values.sex || "male");
      const height = Number(values.heightCm) || 0;
      const weight = Number(values.weightKg) || 0;

      const s = sex === "male" ? 5 : -161;
      const bmr = 10 * weight + 6.25 * height - 5 * age + s;

      return { bmr: `${formatInteger(bmr)} kcal/day` };
    },
    resultLabels: { bmr: "Estimated BMR" },
    relatedSlugs: ["tdee-calculator", "calorie-calculator", "bmi-calculator"]
  },
  {
    name: "TDEE Calculator",
    slug: "tdee-calculator",
    category: "Health Calculators",
    description:
      "Estimate Total Daily Energy Expenditure (TDEE) from BMR and a rough activity multiplier.",
    inputs: [
      { name: "age", label: "Age", type: "number", required: true, min: 10, max: 120, helperText: "Used in the BMR estimate before the activity multiplier is applied." },
      {
        name: "sex",
        label: "Sex",
        type: "select",
        required: true,
        defaultValue: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" }
        ]
      },
      { name: "heightCm", label: "Height (cm)", type: "number", required: true, min: 50, max: 250, helperText: "Enter centimetres for the BMR formula." },
      { name: "weightKg", label: "Weight (kg)", type: "number", required: true, min: 20, max: 350, helperText: "Enter kilograms; the result remains an estimate." },
      {
        name: "activityLevel",
        label: "Activity level",
        type: "select",
        required: true,
        defaultValue: "moderate",
        options: [
          { value: "sedentary", label: "Sedentary (little/no exercise)" },
          { value: "light", label: "Light (1–3 days/week)" },
          { value: "moderate", label: "Moderate (3–5 days/week)" },
          { value: "active", label: "Active (6–7 days/week)" },
          { value: "veryActive", label: "Very active (physical job/training)" }
        ]
      }
    ],
    calculate: (values) => {
      const age = Number(values.age) || 0;
      const sex = String(values.sex || "male");
      const height = Number(values.heightCm) || 0;
      const weight = Number(values.weightKg) || 0;
      const activity = String(values.activityLevel || "moderate");

      const s = sex === "male" ? 5 : -161;
      const bmr = 10 * weight + 6.25 * height - 5 * age + s;

      const multiplier =
        activity === "sedentary"
          ? 1.2
          : activity === "light"
            ? 1.375
            : activity === "moderate"
              ? 1.55
              : activity === "active"
                ? 1.725
                : 1.9;

      const tdee = bmr * multiplier;
      const cut = Math.max(tdee - 500, 0);
      const gain = tdee + 500;

      return {
        tdee: `${formatInteger(tdee)} kcal/day`,
        cutCalories: `${formatInteger(cut)} kcal/day`,
        maintainCalories: `${formatInteger(tdee)} kcal/day`,
        gainCalories: `${formatInteger(gain)} kcal/day`
      };
    },
    resultLabels: {
      tdee: "Estimated TDEE",
      cutCalories: "Cut (approx. -500 kcal)",
      maintainCalories: "Estimated maintenance",
      gainCalories: "Gain (approx. +500 kcal)"
    },
    relatedSlugs: ["bmr-calculator", "calorie-calculator", "bmi-calculator"]
  },
  {
    name: "Calorie Calculator",
    slug: "calorie-calculator",
    category: "Health Calculators",
    description:
      "Estimate daily calorie needs and simple targets from BMR, activity, and your entered details.",
    inputs: [
      { name: "age", label: "Age", type: "number", required: true, min: 10, max: 120 },
      {
        name: "sex",
        label: "Sex",
        type: "select",
        required: true,
        defaultValue: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" }
        ]
      },
      { name: "heightCm", label: "Height (cm)", type: "number", required: true, min: 50, max: 250 },
      { name: "weightKg", label: "Weight (kg)", type: "number", required: true, min: 20, max: 350 },
      {
        name: "activityLevel",
        label: "Activity level",
        type: "select",
        required: true,
        defaultValue: "moderate",
        options: [
          { value: "sedentary", label: "Sedentary (little/no exercise)" },
          { value: "light", label: "Light (1–3 days/week)" },
          { value: "moderate", label: "Moderate (3–5 days/week)" },
          { value: "active", label: "Active (6–7 days/week)" },
          { value: "veryActive", label: "Very active (physical job/training)" }
        ],
        helperText:
          "Choose the closest typical week; multipliers are rough estimates, not measured energy use."
      }
    ],
    calculate: (values) => {
      const age = Number(values.age) || 0;
      const sex = String(values.sex || "male");
      const height = Number(values.heightCm) || 0;
      const weight = Number(values.weightKg) || 0;
      const activity = String(values.activityLevel || "moderate");

      const s = sex === "male" ? 5 : -161;
      const bmr = 10 * weight + 6.25 * height - 5 * age + s;

      const multiplier =
        activity === "sedentary"
          ? 1.2
          : activity === "light"
            ? 1.375
            : activity === "moderate"
              ? 1.55
              : activity === "active"
                ? 1.725
                : 1.9;

      const maintenance = bmr * multiplier;
      const mildLoss = Math.max(maintenance - 250, 0);
      const loss = Math.max(maintenance - 500, 0);
      const gain = maintenance + 500;

      return {
        maintenanceCalories: `${formatInteger(maintenance)} kcal/day`,
        mildWeightLossCalories: `${formatInteger(mildLoss)} kcal/day`,
        weightLossCalories: `${formatInteger(loss)} kcal/day`,
        weightGainCalories: `${formatInteger(gain)} kcal/day`
      };
    },
    resultLabels: {
      maintenanceCalories: "Maintenance",
      mildWeightLossCalories: "Mild weight loss (approx. -250 kcal)",
      weightLossCalories: "Weight loss (approx. -500 kcal)",
      weightGainCalories: "Weight gain (approx. +500 kcal)"
    },
    relatedSlugs: ["tdee-calculator", "bmr-calculator", "bmi-calculator"]
  },
  {
    name: "Tip Calculator",
    slug: "tip-calculator",
    category: "Daily Life Calculators",
    description:
      "Calculate tip amount, total bill, and split per person for restaurants and services.",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "GBP",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      { name: "billAmount", label: "Bill amount", type: "number", required: true, min: 0, max: MAX_EVERYDAY_AMOUNT, step: 0.01, inputMode: "decimal", helperText: "Enter the pre-tip bill amount. Include service charges only if you want to tip on them." },
        { name: "tipPercentage", label: "Tip percentage (%)", type: "number", required: true, min: 0, max: 100, defaultValue: "15", step: 0.01, helperText: "Choose any rate, including 0%. Check the bill for an existing service charge first." },
      { name: "numberOfPeople", label: "Number of people", type: "number", required: true, min: 1, max: 10000, step: 1, defaultValue: "1", validate: (value) => Number.isInteger(Number(value)) ? undefined : "Enter a whole number of people.", helperText: "Enter a whole number of people, at least 1. Shares are rounded to the nearest penny." }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "GBP";
      const bill = Number(values.billAmount) || 0;
      const tipPct = Number(values.tipPercentage) || 0;
      const people = Number(values.numberOfPeople);
      const { tipAmount, totalBill, amountPerPerson } = calculateTipSummary(bill, tipPct, people);

      return {
        tipAmount: formatCurrency(tipAmount, currency),
        totalBill: formatCurrency(totalBill, currency),
        amountPerPerson: formatCurrency(amountPerPerson, currency)
      };
    },
    resultLabels: {
      tipAmount: "Tip amount",
      totalBill: "Total bill",
      amountPerPerson: "Approximate amount per person"
    },
    relatedSlugs: ["vat-calculator", "percentage-calculator"]
  },
  {
    name: "UK Savings Calculator",
    slug: "savings-calculator",
    category: "Financial Calculators",
    description:
      "Project savings from a starting balance and monthly deposits using AER or a nominal annual rate. Explore a growth chart and annual breakdown.",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "GBP",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      { name: "startingSavings", label: "Starting savings", type: "number", required: true, min: 0, max: 1e12, step: 0.01, inputMode: "decimal", helperText: "Current balance to include in this projection before any future deposits." },
      { name: "monthlyDeposit", label: "Monthly deposit", type: "number", required: true, min: 0, max: 1e12, step: 0.01, inputMode: "decimal", helperText: "Amount assumed to be added after interest each month; withdrawals are not modeled." },
      { name: "rateType", label: "Annual rate type", type: "select", required: true, defaultValue: "nominal", options: [{ value: "nominal", label: "Nominal annual rate" }, { value: "aer", label: "AER (includes annual compounding)" }], helperText: "Choose AER when entering an advertised AER; the two rate conventions use different monthly rates." },
      { name: "annualInterestRate", label: "Annual interest rate (%)", type: "number", required: true, min: 0, max: 50, step: 0.01, helperText: "User-entered rate assumption; banks can change rates and provider terms may differ." },
      { name: "years", label: "Time period (years)", type: "number", required: true, min: 1, max: 60, step: 1, validate: (value) => Number.isInteger(Number(value)) ? undefined : "Enter a whole number of years.", helperText: "Length of the savings projection in whole years." }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "GBP";
      const start = Number(values.startingSavings) || 0;
      const monthly = Number(values.monthlyDeposit) || 0;
      const annualRate = Number(values.annualInterestRate) || 0;
      const years = Number(values.years) || 0;

      const { finalBalance, totalDeposits, totalInterest } = projectSavings(start, monthly, annualRate, years, values.rateType === "aer" ? "aer" : "nominal");

      return {
        finalBalance: formatCurrency(finalBalance, currency),
        totalDeposits: formatCurrency(totalDeposits, currency),
        totalInterest: formatCurrency(totalInterest, currency)
      };
    },
    resultLabels: {
      finalBalance: "Estimated final balance",
      totalDeposits: "Total deposits",
      totalInterest: "Estimated interest"
    },
    relatedSlugs: ["compound-interest-calculator", "investment-calculator"]
  },
  {
    name: "Investment Calculator",
    slug: "investment-calculator",
    category: "Financial Calculators",
    description:
      "Project investment growth or solve for contributions, starting capital, return rate and investment length. Explore annual and monthly accumulation schedules.",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "GBP",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      { name: "initialAmount", label: "Initial investment amount", type: "number", required: true, min: 0, helperText: "Starting amount included in this projection; investment values can rise or fall." },
      { name: "recurringContribution", label: "Recurring contribution", type: "number", required: true, min: 0, helperText: "Amount assumed to be invested at the end of each selected contribution period." },
      {
        name: "contributionFrequency",
        label: "Contribution frequency",
        type: "select",
        required: true,
        defaultValue: "monthly",
        options: [
          { value: "monthly", label: "Monthly" },
          { value: "annual", label: "Annually" }
        ]
      },
      { name: "annualReturnRate", label: "Nominal annual return (%)", type: "number", required: true, min: -99.99, max: 1000, step: 0.01, helperText: "Assumption for projection only; future returns are not guaranteed and losses are possible." },
      { name: "compoundsPerYear", label: "Compounding frequency", type: "select", defaultValue: "1", options: [{ value: "1", label: "Annually" }, { value: "2", label: "Semi-annually" }, { value: "4", label: "Quarterly" }, { value: "12", label: "Monthly" }, { value: "365", label: "Daily" }] },
      { name: "contributionTiming", label: "Contribution timing", type: "select", defaultValue: "end", options: [{ value: "beginning", label: "Beginning of period" }, { value: "end", label: "End of period" }] },
      { name: "years", label: "Time period (years)", type: "number", required: true, min: 0, max: 100, helperText: "Length of the investment projection in whole years." }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "GBP";
      try {
        const result = calculateInvestment({
          mode: "end", startingAmount: Number(values.initialAmount),
          contribution: Number(values.recurringContribution), targetAmount: 0,
          months: Number(values.years) * 12, annualRate: Number(values.annualReturnRate),
          compoundsPerYear: Number(values.compoundsPerYear ?? 1),
          contributionFrequency: String(values.contributionFrequency ?? "monthly") as "monthly" | "annual",
          timing: String(values.contributionTiming ?? "end") as "beginning" | "end"
        });
        return { endingBalance: formatCurrency(result.endingCents / 100, currency),
          totalContributed: formatCurrency((result.initialCents + result.contributionCents) / 100, currency),
          totalGrowth: formatCurrency(result.growthCents / 100, currency) };
      } catch {
        return { endingBalance: "Invalid investment assumptions", totalContributed: "Invalid investment assumptions", totalGrowth: "Invalid investment assumptions" };
      }
    },
    resultLabels: { endingBalance: "Estimated ending balance", totalContributed: "Total invested capital", totalGrowth: "Estimated growth / loss" },
    relatedSlugs: ["savings-calculator", "compound-interest-calculator", "retirement-calculator"]
  },
  {
    name: "Retirement Calculator",
    slug: "retirement-calculator",
    category: "Financial Calculators",
    description:
      "Estimate a simplified retirement savings projection based on your inputs for contributions and expected returns.",
    renderer: "retirement",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "GBP",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      { name: "currentAge", label: "Current age", type: "number", required: true, min: 16, max: 80, defaultValue: "30", step: 1, validate: value => Number.isInteger(Number(value)) ? undefined : "Enter your age in whole years." },
      { name: "retirementAge", label: "Planned retirement age", type: "number", required: true, min: 17, max: 90, defaultValue: "67", step: 1, validate: (value, values) => !Number.isInteger(Number(value)) ? "Enter retirement age in whole years." : Number(value) <= Number(values.currentAge) ? "Retirement age must be greater than current age." : undefined },
      { name: "currentSavings", label: "Current savings", type: "number", required: true, min: 0, defaultValue: "20000", step: 0.01, helperText: "Enter 0 if you have no starting savings." },
      { name: "monthlyContribution", label: "Monthly contribution", type: "number", required: true, min: 0, defaultValue: "300", step: 0.01, helperText: "Constant amount added at the end of each month." },
      { name: "expectedAnnualReturn", label: "Expected annual return (%)", type: "number", required: true, min: -100, max: 50, defaultValue: "5", step: 0.01, helperText: "Supported range: −100% to 50%. This is an assumption, not a guarantee." }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "GBP";
      const currentAge = Number(values.currentAge) || 0;
      const retirementAge = Number(values.retirementAge) || 0;
      const currentSavings = Number(values.currentSavings) || 0;
      const monthlyContribution = Number(values.monthlyContribution) || 0;
      const annualReturn = Number(values.expectedAnnualReturn) || 0;

      const years = Math.max(retirementAge - currentAge, 0);
      const months = years * 12;
      const r = annualReturn / 100 / 12;

      let balance = currentSavings;
      for (let i = 0; i < months; i++) {
        balance = balance * (1 + r) + monthlyContribution;
      }

      const totalContributions = currentSavings + monthlyContribution * months;
      const totalGrowth = balance - totalContributions;

      return {
        projectedRetirementSavings: formatCurrency(balance, currency),
        totalContributions: formatCurrency(totalContributions, currency),
        totalGrowth: formatCurrency(totalGrowth, currency)
      };
    },
    resultLabels: {
      projectedRetirementSavings: "Projected retirement savings",
      totalContributions: "Total contributions",
      totalGrowth: "Total growth"
    },
    relatedSlugs: ["investment-calculator", "compound-interest-calculator", "savings-calculator"]
  },
  {
    name: "GPA Calculator",
    slug: "gpa-calculator",
    category: "Math Calculators",
    description:
      "Estimate GPA from entered credits and letter grades using a simple 4.0 scale.",
    inputs: [
      {
        name: "courseCount",
        label: "Number of courses",
        type: "select",
        required: true,
        defaultValue: "4",
        options: Array.from({ length: 8 }, (_, i) => ({
          value: String(i + 1),
          label: String(i + 1)
        }))
      },
      ...Array.from({ length: 8 }, (_, i) => {
        const idx = i + 1;
        const showWhen = (values: Record<string, string>) =>
          Number(values.courseCount || 0) >= idx;
        return [
          {
            name: `course${idx}Credits`,
            label: `Course ${idx} credits or weight`,
            type: "number" as const,
            min: 0,
            helperText: "Enter the course credit value or weighting used for this estimate.",
            requiredWhen: showWhen,
            showWhen
          },
          {
            name: `course${idx}Grade`,
            label: `Course ${idx} letter grade`,
            type: "select" as const,
            helperText: "Uses the calculator's built-in simple 4.0 grade-point scale, not an official transcript scale.",
            requiredWhen: showWhen,
            showWhen,
            options: [
              { value: "A", label: "A (4.0)" },
              { value: "A-", label: "A- (3.7)" },
              { value: "B+", label: "B+ (3.3)" },
              { value: "B", label: "B (3.0)" },
              { value: "B-", label: "B- (2.7)" },
              { value: "C+", label: "C+ (2.3)" },
              { value: "C", label: "C (2.0)" },
              { value: "C-", label: "C- (1.7)" },
              { value: "D", label: "D (1.0)" },
              { value: "F", label: "F (0.0)" }
            ]
          }
        ];
      }).flat()
    ],
    calculate: (values) => {
      const gradePoints: Record<string, number> = {
        A: 4.0,
        "A-": 3.7,
        "B+": 3.3,
        B: 3.0,
        "B-": 2.7,
        "C+": 2.3,
        C: 2.0,
        "C-": 1.7,
        D: 1.0,
        F: 0.0
      };

      const count = Math.min(Math.max(Number(values.courseCount) || 0, 1), 8);
      let totalCredits = 0;
      let qualityPoints = 0;

      for (let i = 1; i <= count; i++) {
        const credits = Number(values[`course${i}Credits`]) || 0;
        const grade = String(values[`course${i}Grade`] || "");
        const points = gradePoints[grade];
        totalCredits += credits;
        qualityPoints += credits * (points ?? 0);
      }

      const gpa = totalCredits > 0 ? qualityPoints / totalCredits : 0;

      return {
        gpa: Number(formatNumber(gpa, 2)),
        totalCredits: Number(formatNumber(totalCredits, 1))
      };
    },
    resultLabels: {
      gpa: "Estimated GPA (simple 4.0 scale)",
      totalCredits: "Total entered credits"
    },
    relatedSlugs: ["grade-calculator", "percentage-calculator"]
  },
  {
    name: "Grade Calculator",
    slug: "grade-calculator",
    category: "Math Calculators",
    description:
      "Estimate the final exam grade required to reach a desired overall grade based on entered weights.",
    inputs: [
      { name: "currentGrade", label: "Current grade so far (%)", type: "number", required: true, min: 0, max: 100, step: 0.01, helperText: "Enter the percentage for completed work represented by the completed weight." },
      { name: "completedWeight", label: "Completed coursework weight (%)", type: "number", required: true, min: 0, max: 100, step: 0.01, helperText: "Enter 70 for 70%, not 0.70." },
      { name: "desiredFinalGrade", label: "Desired overall grade (%)", type: "number", required: true, min: 0, max: 100, step: 0.01, helperText: "Target overall course percentage before any institution-specific rounding or curve." },
      { name: "finalExamWeight", label: "Final exam weight (%)", type: "number", required: true, min: 0.01, max: 100, step: 0.01, helperText: "Enter the final exam's contribution to the overall grade as a percent." }
    ],
    calculate: (values) => {
      const current = Number(values.currentGrade) || 0;
      const completedW = Number(values.completedWeight) || 0;
      const desired = Number(values.desiredFinalGrade) || 0;
      const finalW = Number(values.finalExamWeight) || 0;

      // required = (desired - current*(completedW/100)) / (finalW/100)
      const required = (desired - current * (completedW / 100)) / (finalW / 100);

      return {
        requiredFinalExamGrade: Number.isFinite(required)
          ? Number(formatNumber(required, 2))
          : "—"
      };
    },
    resultLabels: {
      requiredFinalExamGrade: "Estimated required final exam grade (%)"
    },
    relatedSlugs: ["gpa-calculator", "percentage-calculator"]
  },
  {
    name: "Date Calculator",
    slug: "date-calculator",
    category: "Date and Time Calculators",
    description:
      "Calculate a resulting date by adding or subtracting days, weeks, months, or years from a selected start date.",
    inputs: [
      { name: "startDate", label: "Start date", type: "date", required: true, helperText: "Choose the date to calculate from." },
      { name: "amount", label: "Amount to add or subtract", type: "number", required: true, min: 0, step: 1, helperText: "Use a whole number. Weeks are treated as 7 calendar days." },
      {
        name: "unit",
        label: "Unit",
        type: "select",
        required: true,
        defaultValue: "days",
        options: [
          { value: "days", label: "Days" },
          { value: "weeks", label: "Weeks" },
          { value: "months", label: "Months" },
          { value: "years", label: "Years" }
        ]
      },
      {
        name: "operation",
        label: "Operation",
        type: "select",
        required: true,
        defaultValue: "add",
        options: [
          { value: "add", label: "Add" },
          { value: "subtract", label: "Subtract" }
        ]
      }
    ],
    calculate: (values) => {
      const startStr = String(values.startDate || "");
      const amount = Number(values.amount) || 0;
      const unit = String(values.unit || "days");
      const op = String(values.operation || "add");
      const sign = op === "subtract" ? -1 : 1;

      const start = new Date(startStr);
      if (Number.isNaN(start.getTime())) {
        return { resultingDate: "Invalid date", dayOfWeek: "—" };
      }

      const d = new Date(start);
      if (unit === "days") d.setDate(d.getDate() + sign * amount);
      else if (unit === "weeks") d.setDate(d.getDate() + sign * amount * 7);
      else if (unit === "months") d.setMonth(d.getMonth() + sign * amount);
      else if (unit === "years") d.setFullYear(d.getFullYear() + sign * amount);

      const resultingDate = d.toISOString().slice(0, 10);
      const dayOfWeek = new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(d);

      return { resultingDate, dayOfWeek };
    },
    resultLabels: {
      resultingDate: "Resulting date (YYYY-MM-DD)",
      dayOfWeek: "Day of week"
    },
    relatedSlugs: ["age-calculator", "time-duration-calculator"]
  },
  {
    name: "Time Duration Calculator",
    slug: "time-duration-calculator",
    category: "Date and Time Calculators",
    description: "Calculate a general duration between entered start and end date-times.",
    inputs: [
      { name: "startDateTime", label: "Start date & time", type: "datetime", required: true, helperText: "Enter the local start date and time." },
      { name: "endDateTime", label: "End date & time", type: "datetime", required: true, helperText: "Enter the local end date and time. Same time returns zero; earlier end times are not accepted." }
    ],
    calculate: (values) => {
      const start = new Date(String(values.startDateTime || ""));
      const end = new Date(String(values.endDateTime || ""));
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return {
          totalDays: "Invalid date/time",
          totalHours: "—",
          totalMinutes: "—"
        };
      }
      const diffMs = end.getTime() - start.getTime();
      if (diffMs < 0) {
        return {
          totalDays: "End must be after start",
          totalHours: "—",
          totalMinutes: "—"
        };
      }
      const totalMinutes = Math.floor(diffMs / 60000);
      const totalHours = Math.floor(diffMs / 3600000);
      const totalDays = Math.floor(diffMs / 86400000);
      return { totalDays, totalHours, totalMinutes };
    },
    resultLabels: {
      totalDays: "Total days",
      totalHours: "Total hours",
      totalMinutes: "Total minutes"
    },
    relatedSlugs: ["date-calculator", "age-calculator"]
  },
  {
    name: "Body Fat Calculator",
    slug: "body-fat-calculator",
    category: "Health Calculators",
    description:
      "Estimate body fat percentage from tape measurements using the US Navy method; not a medical diagnosis.",
    inputs: [
      {
        name: "sex",
        label: "Sex",
        type: "select",
        required: true,
        defaultValue: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" }
        ]
      },
      { name: "age", label: "Age", type: "number", required: true, min: 10, max: 120, helperText: "Used for context only; the US Navy formula here is circumference based." },
      { name: "heightCm", label: "Height (cm)", type: "number", required: true, min: 50, max: 250 },
      { name: "weightKg", label: "Weight (kg)", type: "number", required: true, min: 20, max: 350, helperText: "Weight is optional for the US Navy formula but included for context." },
      { name: "waistCm", label: "Waist (cm)", type: "number", required: true, min: 30, max: 200, helperText: "Measure consistently with a flexible tape; small errors can change the estimate." },
      { name: "neckCm", label: "Neck (cm)", type: "number", required: true, min: 20, max: 80 },
      {
        name: "hipCm",
        label: "Hip (cm)",
        type: "number",
        min: 30,
        max: 200,
        showWhen: (v) => v.sex === "female",
        requiredWhen: (v) => v.sex === "female"
      }
    ],
    calculate: (values) => {
      const sex = String(values.sex || "male");
      const height = Number(values.heightCm) || 0;
      const waist = Number(values.waistCm) || 0;
      const neck = Number(values.neckCm) || 0;
      const hip = Number(values.hipCm) || 0;

      const log10 = (x: number) => Math.log(x) / Math.LN10;

      let bf = NaN;
      if (sex === "male") {
        // 495 / (1.0324 - 0.19077*log10(waist-neck) + 0.15456*log10(height)) - 450
        bf =
          495 /
            (1.0324 -
              0.19077 * log10(Math.max(waist - neck, 1e-6)) +
              0.15456 * log10(Math.max(height, 1e-6))) -
          450;
      } else {
        // 495 / (1.29579 - 0.35004*log10(waist+hip-neck) + 0.221*log10(height)) - 450
        bf =
          495 /
            (1.29579 -
              0.35004 * log10(Math.max(waist + hip - neck, 1e-6)) +
              0.221 * log10(Math.max(height, 1e-6))) -
          450;
      }

      const rounded = Number(formatNumber(bf, 1));

      let category = "Average";
      if (sex === "male") {
        if (bf < 6) category = "Essential fat";
        else if (bf < 14) category = "Athletes";
        else if (bf < 18) category = "Fitness";
        else if (bf < 25) category = "Average";
        else category = "Obese";
      } else {
        if (bf < 14) category = "Essential fat";
        else if (bf < 21) category = "Athletes";
        else if (bf < 25) category = "Fitness";
        else if (bf < 32) category = "Average";
        else category = "Obese";
      }

      return {
        bodyFatPercentage: `${rounded}%`,
        category
      };
    },
    resultLabels: {
      bodyFatPercentage: "Body fat %",
      category: "Category"
    },
    relatedSlugs: ["bmi-calculator", "calorie-calculator", "tdee-calculator"]
  },
  {
    name: "Ideal Weight Calculator",
    slug: "ideal-weight-calculator",
    category: "Health Calculators",
    description:
      "Estimate a formula-based ideal weight reference range; not a personal medical target.",
    inputs: [
      {
        name: "sex",
        label: "Sex",
        type: "select",
        required: true,
        defaultValue: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" }
        ]
      },
      { name: "heightCm", label: "Height (cm)", type: "number", required: true, min: 100, max: 230, helperText: "Used for a general reference estimate only; health targets depend on individual context." }
    ],
    calculate: (values) => {
      const sex = String(values.sex || "male");
      const heightCm = Number(values.heightCm) || 0;
      const inches = heightCm / 2.54;
      const inchesOver5ft = Math.max(inches - 60, 0);
      const base = sex === "male" ? 50 : 45.5;
      const ideal = base + 2.3 * inchesOver5ft;
      const low = ideal * 0.9;
      const high = ideal * 1.1;
      return {
        idealWeightRange: `${formatNumber(low, 1)} – ${formatNumber(high, 1)} kg`
      };
    },
    resultLabels: {
      idealWeightRange: "Ideal weight range"
    },
    relatedSlugs: ["bmi-calculator", "body-fat-calculator"]
  },
  {
    name: "Ovulation Calculator",
    slug: "ovulation-calculator",
    category: "Health Calculators",
    description:
      "Estimate a likely ovulation date and fertile window from the last period start date and average cycle length; general guide only.",
    inputs: [
      { name: "lastPeriodStartDate", label: "Last period start date", type: "date", required: true },
      { name: "averageCycleLength", label: "Average cycle length (days)", type: "number", required: true, min: 20, max: 45, step: 1, defaultValue: "28" }
    ],
    calculate: (values) => {
      const startStr = String(values.lastPeriodStartDate || "");
      const cycle = Number(values.averageCycleLength) || 28;
      const start = new Date(startStr);
      if (Number.isNaN(start.getTime())) {
        return {
          estimatedOvulationDate: "Invalid date",
          fertileWindowStart: "—",
          fertileWindowEnd: "—"
        };
      }

      // Ovulation approx 14 days before next period.
      const ovulation = new Date(start);
      ovulation.setDate(ovulation.getDate() + (cycle - 14));

      const fertileStart = new Date(ovulation);
      fertileStart.setDate(fertileStart.getDate() - 5);

      const fertileEnd = new Date(ovulation);
      fertileEnd.setDate(fertileEnd.getDate() + 1);

      const fmt = (d: Date) => d.toISOString().slice(0, 10);
      return {
        estimatedOvulationDate: fmt(ovulation),
        fertileWindowStart: fmt(fertileStart),
        fertileWindowEnd: fmt(fertileEnd)
      };
    },
    resultLabels: {
      estimatedOvulationDate: "Estimated ovulation date",
      fertileWindowStart: "Likely fertile window start",
      fertileWindowEnd: "Likely fertile window end"
    },
    relatedSlugs: ["date-calculator", "age-calculator"]
  },
  {
    name: "Pregnancy Calculator",
    slug: "pregnancy-calculator",
    category: "Health Calculators",
    description:
      "Estimate a due date, current pregnancy week, and trimester based on the last menstrual period (LMP); general guide only.",
    inputs: [
      {
        name: "lastMenstrualPeriodDate",
        label: "Last menstrual period start date",
        type: "date",
        required: true
      }
    ],
    calculate: (values) => {
      const lmpStr = String(values.lastMenstrualPeriodDate || "");
      const lmp = new Date(lmpStr);
      if (Number.isNaN(lmp.getTime())) {
        return {
          estimatedDueDate: "Invalid date",
          currentPregnancyWeek: "—",
          trimester: "—"
        };
      }

      // Naegele's rule: due date = LMP + 280 days
      const due = new Date(lmp);
      due.setDate(due.getDate() + 280);

      const today = new Date();
      const diffDays = Math.floor(
        (today.getTime() - lmp.getTime()) / (1000 * 60 * 60 * 24)
      );
      const weeks = diffDays >= 0 ? Math.floor(diffDays / 7) + 1 : 0;

      const trimester =
        weeks <= 0
          ? "—"
          : weeks <= 13
            ? "First trimester"
            : weeks <= 27
              ? "Second trimester"
              : "Third trimester";

      return {
        estimatedDueDate: due.toISOString().slice(0, 10),
        currentPregnancyWeek: weeks > 0 ? `Week ${weeks}` : "Not started yet",
        trimester
      };
    },
    resultLabels: {
      estimatedDueDate: "Estimated due date",
      currentPregnancyWeek: "Current pregnancy week",
      trimester: "Trimester"
    },
    relatedSlugs: ["ovulation-calculator", "date-calculator"]
  },
  {
    name: "Scientific Calculator",
    slug: "scientific-calculator",
    category: "Math Calculators",
    description:
      "Evaluate expressions with parentheses, powers, square root, trig, logs, and π.",
    renderer: "scientific",
    inputs: [
      {
        name: "expression",
        label: "Expression",
        type: "text",
        required: true,
        helperText:
          "Supported: + - * / ^ ( ), sqrt(), sin(), cos(), tan(), log() base 10, ln(), and pi. Trig uses radians; results are rounded for display."
      }
    ],
    calculate: (values) => {
      const expression = String(values.expression || "").trim();
      if (!expression) return { result: "Enter an expression." };
      try {
        const result = evaluateExpression(expression);
        return { result: Number(formatNumber(result, 10)) };
      } catch (e) {
        return { result: "Invalid expression" };
      }
    },
    resultLabels: {
      result: "Calculated result"
    },
    relatedSlugs: ["fraction-calculator", "standard-deviation-calculator", "percentage-calculator"]
  },
  {
    name: "Fraction Calculator",
    slug: "fraction-calculator",
    category: "Math Calculators",
    description:
      "Add, subtract, multiply, or divide fractions and see simplified and decimal results.",
    inputs: [
      { name: "fraction1", label: "Fraction 1 (a/b)", type: "text", required: true, helperText: "Use numerator/denominator format, such as 3/4 or -5/8. Convert mixed numbers first." },
      {
        name: "operator",
        label: "Operator",
        type: "select",
        required: true,
        defaultValue: "+",
        options: [
          { value: "+", label: "Add (+)" },
          { value: "-", label: "Subtract (-)" },
          { value: "*", label: "Multiply (×)" },
          { value: "/", label: "Divide (÷)" }
        ]
      },
      { name: "fraction2", label: "Fraction 2 (a/b)", type: "text", required: true, helperText: "Denominator cannot be 0. For division, the second fraction cannot be 0/anything." }
    ],
    calculate: (values) => {
      function parseFraction(s: string) {
        const raw = s.trim();
        const parts = raw.split("/");
        if (parts.length !== 2) throw new Error("Invalid fraction");
        const n = Number(parts[0]);
        const d = Number(parts[1]);
        if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) {
          throw new Error("Invalid fraction");
        }
        return { n, d };
      }
      function gcd(a: number, b: number): number {
        let x = Math.abs(a);
        let y = Math.abs(b);
        while (y) {
          const t = x % y;
          x = y;
          y = t;
        }
        return x || 1;
      }
      function simplify(n: number, d: number) {
        const g = gcd(n, d);
        const nn = n / g;
        const dd = d / g;
        // normalize sign
        if (dd < 0) return { n: -nn, d: -dd };
        return { n: nn, d: dd };
      }

      try {
        const f1 = parseFraction(String(values.fraction1 || ""));
        const f2 = parseFraction(String(values.fraction2 || ""));
        const op = String(values.operator || "+");

        let n = 0;
        let d = 1;
        if (op === "+") {
          n = f1.n * f2.d + f2.n * f1.d;
          d = f1.d * f2.d;
        } else if (op === "-") {
          n = f1.n * f2.d - f2.n * f1.d;
          d = f1.d * f2.d;
        } else if (op === "*") {
          n = f1.n * f2.n;
          d = f1.d * f2.d;
        } else if (op === "/") {
          n = f1.n * f2.d;
          d = f1.d * f2.n;
          if (d === 0) throw new Error("Division by zero");
        }

        const simp = simplify(n, d);
        const dec = simp.n / simp.d;
        return {
          resultFraction: `${n}/${d}`,
          simplifiedFraction: `${simp.n}/${simp.d}`,
          decimalEquivalent: Number(formatNumber(dec, 6))
        };
      } catch {
        return {
          resultFraction: "Invalid input",
          simplifiedFraction: "—",
          decimalEquivalent: "—"
        };
      }
    },
    resultLabels: {
      resultFraction: "Raw fraction result",
      simplifiedFraction: "Simplified fraction",
      decimalEquivalent: "Decimal equivalent (rounded)"
    },
    relatedSlugs: ["scientific-calculator", "percentage-calculator"]
  },
  {
    name: "Standard Deviation Calculator",
    slug: "standard-deviation-calculator",
    category: "Math Calculators",
    description:
      "Calculate mean, variance, and standard deviation for a list of numbers.",
    inputs: [
      {
        name: "listOfNumbers",
        label: "List of numbers",
        type: "textarea",
        required: true,
        helperText: "Enter values separated by commas or spaces (e.g. 2, 4, 4, 4, 5). Non-numeric entries are ignored."
      },
      {
        name: "mode",
        label: "Standard deviation mode",
        type: "select",
        helperText: "Sample divides by n−1; Population divides by n. Default is Sample.",
        required: true,
        defaultValue: "sample",
        options: [
          { value: "sample", label: "Sample (divide by n−1)" },
          { value: "population", label: "Population (divide by n)" }
        ]
      }
    ],
    calculate: (values) => {
      const raw = String(values.listOfNumbers || "");
      const mode = String(values.mode || "sample");
      const parts = raw
        .split(/[\s,]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      const nums = parts.map((p) => Number(p)).filter((n) => Number.isFinite(n));

      if (nums.length === 0) {
        return { mean: "Enter numbers", variance: "—", standardDeviation: "—" };
      }
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sq = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0);
      const denom = mode === "population" ? nums.length : Math.max(nums.length - 1, 1);
      const variance = sq / denom;
      const sd = Math.sqrt(variance);

      return {
        mean: Number(formatNumber(mean, 6)),
        variance: Number(formatNumber(variance, 6)),
        standardDeviation: Number(formatNumber(sd, 6))
      };
    },
    resultLabels: {
      mean: "Mean (average)",
      variance: "Variance (selected mode)",
      standardDeviation: "Standard deviation (selected mode)"
    },
    relatedSlugs: ["scientific-calculator", "gpa-calculator"]
  },
  {
    name: "Amortization Calculator",
    slug: "amortization-calculator",
    category: "Financial Calculators",
    description:
      "Calculate fixed-rate loan payments, explore extra repayments, and compare annual and monthly amortization schedules.",
    renderer: "amortization",
    inputs: [
      {
        name: "currency",
        label: "Currency",
        type: "select",
        required: true,
        defaultValue: "USD",
        options: [
          { value: "GBP", label: "GBP (£)" },
          { value: "EUR", label: "EUR (€)" },
          { value: "USD", label: "USD ($)" }
        ]
      },
      { name: "loanAmount", label: "Loan amount", type: "number", required: true, min: 0, helperText: "Starting principal balance for the schedule." },
      { name: "annualInterestRate", label: "Annual interest rate (%)", type: "number", required: true, min: 0, max: 50, step: 0.01, helperText: "Annual percentage rate converted to a monthly rate for each schedule row." },
      { name: "loanTermYears", label: "Loan term (years)", type: "number", required: true, min: 0, max: 50 },
      { name: "loanTermMonths", label: "Additional months", type: "number", min: 0, max: 11, defaultValue: "0" },
      { name: "extraMonthly", label: "Extra monthly payment", type: "number", min: 0, step: 0.01, defaultValue: "0" },
      { name: "firstPaymentDate", label: "First payment date (optional)", type: "date" }
    ],
    calculate: (values) => {
      const currency = (values.currency as CurrencyCode) || "USD";
      try {
        if ([values.loanAmount, values.annualInterestRate, values.loanTermYears].some(value => value === undefined || String(value).trim() === "")) {
          throw new Error("Missing required input");
        }
        const schedule = calculateLoanAmortization({
          principal: Number(values.loanAmount), annualRate: Number(values.annualInterestRate),
          years: Number(values.loanTermYears), months: Number(values.loanTermMonths ?? 0),
          extraMonthly: Number(values.extraMonthly ?? 0),
          firstPaymentDate: String(values.firstPaymentDate || "") || undefined
        });
        return {
          monthlyPayment: formatCurrency(schedule.monthlyPaymentCents / 100, currency),
          totalInterest: formatCurrency(schedule.totalInterestCents / 100, currency),
          totalPayment: formatCurrency(schedule.totalPaymentCents / 100, currency)
        };
      } catch {
        return { monthlyPayment: LOAN_PAYMENT_INVALID_MESSAGE, totalInterest: LOAN_PAYMENT_INVALID_MESSAGE, totalPayment: LOAN_PAYMENT_INVALID_MESSAGE };
      }
    },
    resultLabels: {
      monthlyPayment: "Monthly payment",
      totalInterest: "Total interest",
      totalPayment: "Total payment"
    },
    relatedSlugs: ["loan-calculator", "mortgage-calculator"]
  },
  {
    name: "UK Income Tax Calculator",
    slug: "income-tax-calculator",
    category: "Financial Calculators",
    description: "Estimate UK Income Tax, employee National Insurance and take-home pay for 2026/27, including Scotland's tax bands.",
    renderer: "income-tax",
    inputs: [
      { name: "taxYear", label: "Tax year", type: "select", required: true, defaultValue: TAX_YEAR,
        options: [{ value: TAX_YEAR, label: "2026/27 (6 April 2026 – 5 April 2027)" }],
        validate: value => value === TAX_YEAR ? undefined : "Choose a supported tax year." },
      { name: "region", label: "Tax region", type: "select", required: true, defaultValue: "England",
        options: REGIONS.map(value => ({ value, label: value })),
        validate: value => REGIONS.includes(value as TaxRegion) ? undefined : "Choose a UK tax region.",
        helperText: "Choose your tax residence, which may differ from your workplace." },
      { name: "period", label: "Income period", type: "select", required: true, defaultValue: "annual",
        options: [{ value: "annual", label: "Annual" }, { value: "monthly", label: "Monthly" }, { value: "weekly", label: "Weekly" }],
        validate: value => ["annual", "monthly", "weekly"].includes(value) ? undefined : "Choose an income period." },
      { name: "income", label: "Gross employment income (£)", type: "number", required: true, min: 0, max: 100000000, step: .01,
        inputMode: "decimal", helperText: "Before tax, for the selected income period. Assumes steady pay for a full year.",
        validate: (value, values) => Number(value) * (values.period === "monthly" ? 12 : values.period === "weekly" ? 52 : 1) > 100000000 ? "Annual income must not exceed £100 million." : undefined }
    ],
    calculate: values => calculateIncomeTax({ income: Number(values.income), period: String(values.period) as IncomePeriod, region: String(values.region) as TaxRegion, taxYear: String(values.taxYear) }),
    relatedSlugs: ["salary-calculator", "salary-to-hourly-calculator"]
  },
  {
    name: "UK Salary to Hourly Calculator",
    slug: "salary-to-hourly-calculator",
    category: "Financial Calculators",
    description:
      "Convert gross annual salary in pounds to an hourly equivalent using weekly hours and paid weeks. Compare alternative work schedules.",
    inputs: [
      { name: "annualSalary", label: "Annual salary (£)", type: "number", required: true, min: 0, max: 1e12, step: 0.01, inputMode: "decimal", helperText: "Enter gross annual salary before tax, deductions, bonuses, or commissions unless you intend otherwise." },
      { name: "hoursPerWeek", label: "Hours per week", type: "number", required: true, min: 1, max: 168, step: 0.1, defaultValue: "40", helperText: "Use paid or worked hours consistently; overtime and unpaid breaks are not modelled separately." },
      { name: "weeksPerYear", label: "Weeks per year", type: "number", required: true, min: 1, max: 52, step: 0.1, defaultValue: "52", helperText: "Use 52 for full-year paid work or fewer weeks for unpaid gaps." }
    ],
    calculate: (values) => {
      const annual = Number(values.annualSalary) || 0;
      const h = Number(values.hoursPerWeek) || 0;
      const w = Number(values.weeksPerYear) || 0;
      const pay = calculatePayFromAnnual(annual, h, w);
      return {
        hourlyRate: formatCurrency(pay.hourlyRate, "GBP")
      };
    },
    resultLabels: { hourlyRate: "Gross hourly equivalent" },
    relatedSlugs: ["hourly-to-salary-calculator", "income-tax-calculator"]
  },
  {
    name: "UK Hourly to Salary Calculator",
    slug: "hourly-to-salary-calculator",
    category: "Financial Calculators",
    description:
      "Convert an hourly rate in pounds to weekly, average monthly and annual gross pay. Compare part-time and full-time hours before deductions.",
    inputs: [
      { name: "hourlyRate", label: "Hourly rate (£)", type: "number", required: true, min: 0, max: 1e12, step: 0.01, inputMode: "decimal", helperText: "Enter gross hourly pay before tax, deductions, premiums, tips, bonuses, or commissions." },
      { name: "hoursPerWeek", label: "Hours per week", type: "number", required: true, min: 1, max: 168, step: 0.1, defaultValue: "40", helperText: "Use the regular hours assumption you want converted; overtime is not separately modelled." },
      { name: "weeksPerYear", label: "Weeks per year", type: "number", required: true, min: 1, max: 52, step: 0.1, defaultValue: "52", helperText: "Use paid or worked weeks consistently; holiday and sick pay rules are not modelled." }
    ],
    calculate: (values) => {
      const rate = Number(values.hourlyRate) || 0;
      const h = Number(values.hoursPerWeek) || 0;
      const w = Number(values.weeksPerYear) || 0;
      const pay = calculateGrossPay(rate, h, w);

      return {
        weeklySalary: formatCurrency(pay.weeklySalary, "GBP"),
        monthlySalary: formatCurrency(pay.monthlySalary, "GBP"),
        annualSalary: formatCurrency(pay.annualSalary, "GBP")
      };
    },
    resultLabels: {
      weeklySalary: "Gross pay per paid week",
      monthlySalary: "Average monthly gross pay",
      annualSalary: "Annual gross pay"
    },
    relatedSlugs: ["salary-to-hourly-calculator", "income-tax-calculator"]
  },
  {
    name: "Pounds and Kilograms Converter",
    slug: "pounds-kilograms-converter",
    category: "Conversion Calculators",
    description: "Convert pounds to kilograms or kilograms to pounds using the standard conversion factor.",
    inputs: [
      { name: "value", label: "Weight value", type: "number", required: true, min: 0, helperText: "Enter the weight to convert; confirm regulated or medical measurements separately." },
      {
        name: "direction",
        label: "Direction",
        type: "select",
        required: true,
        defaultValue: "lb-to-kg",
        options: [
          { value: "lb-to-kg", label: "Pounds → Kilograms" },
          { value: "kg-to-lb", label: "Kilograms → Pounds" }
        ]
      }
    ],
    calculate: (values) => {
      const v = Number(values.value);
      const dir = String(values.direction || "lb-to-kg");
      const converted = dir === "kg-to-lb" ? v / 0.45359237 : v * 0.45359237;
      return {
        convertedValue: Number.isFinite(converted)
          ? Number(formatNumber(converted, 4))
          : "—"
      };
    },
    resultLabels: { convertedValue: "Converted weight (rounded)" },
    relatedSlugs: ["unit-converter", "miles-kilometers-converter"]
  },
  {
    name: "Miles and Kilometers Converter",
    slug: "miles-kilometers-converter",
    category: "Conversion Calculators",
    description: "Convert miles to kilometers or kilometers to miles using the standard conversion factor.",
    inputs: [
      { name: "value", label: "Distance value", type: "number", required: true, min: 0, helperText: "Enter the distance to convert; use official sources for navigation or regulated measurements." },
      {
        name: "direction",
        label: "Direction",
        type: "select",
        required: true,
        defaultValue: "mi-to-km",
        options: [
          { value: "mi-to-km", label: "Miles → Kilometers" },
          { value: "km-to-mi", label: "Kilometers → Miles" }
        ]
      }
    ],
    calculate: (values) => {
      const v = Number(values.value);
      const dir = String(values.direction || "mi-to-km");
      const converted = dir === "km-to-mi" ? v / 1.609344 : v * 1.609344;
      return {
        convertedValue: Number.isFinite(converted)
          ? Number(formatNumber(converted, 4))
          : "—"
      };
    },
    resultLabels: { convertedValue: "Converted distance (rounded)" },
    relatedSlugs: ["unit-converter", "pounds-kilograms-converter"]
  }
];

applyPhaseOneAudit(calculatorRegistry);
calculatorRegistry.push(...phaseTwoCalculators, ...phaseThreeCalculators, ...phaseFourCalculators);

// Ensure every calculator page has 4-6 safe, closely related internal links.
// We do this centrally so we don't have to manually tune `relatedSlugs` for every entry.
const registryBySlug = new Map(calculatorRegistry.map((c) => [c.slug, c]));

function uniq(list: string[]): string[] {
  return Array.from(new Set(list));
}

const relatedGroups: string[][] = [
  // Mortgage, loans, and repayment planning.
  [
    "mortgage-calculator",
    "loan-calculator",
    "amortization-calculator",
    "compound-interest-calculator",
    "percentage-calculator"
  ],
  // Saving, investing, and long-term planning.
  [
    "savings-calculator",
    "investment-calculator",
    "retirement-calculator",
    "compound-interest-calculator",
    "percentage-calculator"
  ],
  // Tax, salary, and pay-rate estimates.
  [
    "salary-calculator",
    "income-tax-calculator",
    "salary-to-hourly-calculator",
    "hourly-to-salary-calculator",
    "vat-calculator",
    "percentage-calculator"
  ],
  // Sales, VAT, tips, and everyday percentage-based costs.
  [
    "vat-calculator",
    "sales-tax-calculator",
    "tip-calculator",
    "percentage-calculator"
  ],
  // Body composition and weight-related health estimates.
  [
    "bmi-calculator",
    "body-fat-calculator",
    "ideal-weight-calculator",
    "calorie-calculator",
    "bmr-calculator",
    "tdee-calculator"
  ],
  // Nutrition and energy-expenditure estimates.
  [
    "calorie-calculator",
    "bmr-calculator",
    "tdee-calculator",
    "bmi-calculator",
    "body-fat-calculator"
  ],
  // Date, time, and milestone planning.
  [
    "age-calculator",
    "date-calculator",
    "time-duration-calculator",
    "ovulation-calculator",
    "pregnancy-calculator"
  ],
  // Education, fractions, statistics, and general maths helpers.
  [
    "percentage-calculator",
    "scientific-calculator",
    "fraction-calculator",
    "standard-deviation-calculator",
    "gpa-calculator",
    "grade-calculator"
  ],
  // Unit and currency conversion tools.
  [
    "unit-converter",
    "pounds-kilograms-converter",
    "miles-kilometers-converter"
  ]
];

function buildRelatedSlugs(calculator: CalculatorConfig): string[] {
  const currentSlug = calculator.slug;

  const existing = (calculator.relatedSlugs ?? [])
    .filter((s) => s !== currentSlug && registryBySlug.has(s))
    // Keep original order while de-duping
    .filter((s, idx, arr) => arr.indexOf(s) === idx);

  // Phase 1 deliberately limits the mortgage page to these three directly
  // relevant, existing calculators rather than category-wide suggestions.
  if (currentSlug === "mortgage-calculator") return existing;

  const groupCandidates = uniq(
    relatedGroups
      .filter((g) => g.includes(currentSlug))
      .flat()
      .filter((s) => s !== currentSlug && registryBySlug.has(s))
  );

  const sameCategory = calculatorRegistry
    .filter((c) => c.slug !== currentSlug && c.category === calculator.category)
    .map((c) => c.slug);

  let candidates = uniq([
    ...existing,
    ...groupCandidates,
    ...sameCategory
  ]).filter((s) => registryBySlug.has(s) && s !== currentSlug);

  // Keep recommendations concise and relevant: approximately 3–6 links where a
  // calculator has enough close neighbours, without falling back to unrelated
  // site-wide links just to hit a quota.
  candidates = candidates.slice(0, 6);

  return candidates;
}

for (const calculator of calculatorRegistry) {
  calculator.relatedSlugs = buildRelatedSlugs(calculator);
}

export function findCalculatorBySlug(slug: string) {
  return calculatorRegistry.find((calculator) => calculator.slug === slug);
}
