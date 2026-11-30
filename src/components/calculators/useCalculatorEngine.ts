"use client";

import { useState } from "react";
import type {
  CalculatorConfig,
  CalculatorResultShape
} from "@/types/calculatorTypes";
import {
  getInitialValues,
  validateAll,
  parseValues,
  runCalculation,
  type CalculatorErrors
} from "@/lib/calculatorEngine/calculatorEngine";

export function useCalculatorEngine(config: CalculatorConfig) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    getInitialValues(config)
  );
  const [errors, setErrors] = useState<CalculatorErrors>({});
  const [result, setResult] = useState<CalculatorResultShape | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [lastCalculatedValues, setLastCalculatedValues] = useState<Record<string, number | string> | null>(null);

  function handleChange(name: string, value: string) {
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      if (config.slug === "unit-converter" && name === "category") {
        for (const [field, position] of [["fromUnit", 0], ["toUnit", 1]] as const) {
          const input = config.inputs.find((candidate) => candidate.name === field);
          if (input?.type === "select") {
            const options = typeof input.options === "function" ? input.options(next) : input.options;
            next[field] = (options[position] ?? options[0])?.value ?? "";
          }
        }
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleReset() {
    setValues(getInitialValues(config));
    setErrors({});
    setResult(null);
    setHasSubmitted(false);
    setLastCalculatedValues(null);
  }

  function handleSubmit() {
    const newErrors = validateAll(config, values);
    setErrors(newErrors);
    setHasSubmitted(true);

    const hasError = Object.keys(newErrors).length > 0;
    if (hasError) {
      setResult(null);
      return;
    }

    const parsedValues = parseValues(config, values);
    try {
      const calculation = runCalculation(config, parsedValues);
      setResult(calculation);
      setLastCalculatedValues(parsedValues);
    } catch (error) {
      setErrors({ _form: error instanceof Error ? error.message : "Check your inputs and try again." });
      setResult(null);
      setLastCalculatedValues(null);
    }
  }

  return {
    values,
    errors,
    result,
    hasSubmitted,
    handleChange,
    handleSubmit,
    handleReset,
    lastCalculatedValues
  };
}
