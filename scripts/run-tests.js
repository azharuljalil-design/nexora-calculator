const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, ".tmp-test");
const tsconfigPath = path.join(outDir, "tsconfig.tests.json");
const tscScript = require.resolve("typescript/bin/tsc");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  tsconfigPath,
  JSON.stringify(
    {
      compilerOptions: {
        outDir,
        module: "commonjs",
        moduleResolution: "node",
        baseUrl: root,
        paths: { "@/*": ["src/*"] },
        target: "es2020",
        skipLibCheck: true
      },
      files: [
        path.join(root, "tests/financialMath.test.ts"),
        path.join(root, "tests/phaseOne.test.ts"),
        path.join(root, "tests/retirement.test.ts"),
        path.join(root, "tests/loanAmortization.test.ts"),
        path.join(root, "tests/investment.test.ts"),
        path.join(root, "tests/incomeTax.test.ts"),
        path.join(root, "tests/everydayMoney.test.ts"),
        path.join(root, "tests/payAndSavings.test.ts"),
        path.join(root, "src/lib/financialMath.ts"),
        path.join(root, "src/lib/amortization.ts"),
        path.join(root, "src/calculators/calculatorRegistry.ts"),
        path.join(root, "src/lib/format.ts"),
        path.join(root, "src/lib/conversions.ts"),
        path.join(root, "src/lib/mathExpression.ts"),
        path.join(root, "src/lib/calculatorEngine/calculatorEngine.ts")
      ]
    },
    null,
    2
  )
);

execFileSync(process.execPath, [tscScript, "-p", tsconfigPath], { cwd: root, stdio: "inherit" });

execFileSync(
  process.execPath,
  ["--test", path.join(outDir, "tests", "phaseOne.test.js"), path.join(outDir, "tests", "financialMath.test.js"), path.join(outDir, "tests", "retirement.test.js"), path.join(outDir, "tests", "loanAmortization.test.js"), path.join(outDir, "tests", "investment.test.js"), path.join(outDir, "tests", "incomeTax.test.js"), path.join(outDir, "tests", "everydayMoney.test.js"), path.join(outDir, "tests", "payAndSavings.test.js")],
  { cwd: root, stdio: "inherit" }
);
