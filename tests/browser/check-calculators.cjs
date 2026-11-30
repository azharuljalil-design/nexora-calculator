const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const root = path.resolve(__dirname, "../..");
const output = path.join(root, "browser-results");
const origin = "http://127.0.0.1:3000";
const playwright = process.env.PLAYWRIGHT_PACKAGE_ROOT
  ? require(path.join(process.env.PLAYWRIGHT_PACKAGE_ROOT, "node_modules/playwright"))
  : require("playwright");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServer(server) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Preview exited with code ${server.exitCode}`);
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(2000) });
      if (response.ok) return;
    } catch {}
    await pause(500);
  }
  throw new Error("Production preview did not become ready within 60 seconds.");
}

async function calculate(page) {
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
}

async function checkResult(page, value) {
  await page.getByRole("status").getByText(value, { exact: true }).waitFor();
}

async function checkLayoutAndCapture(page, name) {
  const layout = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
  assert.ok(layout.width <= layout.viewport + 1, `${name}: page overflows horizontally (${layout.width} > ${layout.viewport})`);
  const chart = page.locator("section[aria-label]").filter({ has: page.locator('[role="img"]') });
  await chart.first().waitFor();
  const image = chart.first().getByRole("img");
  const description = await image.evaluate((element) => element.getAttribute("aria-label") || (element.getAttribute("aria-labelledby") || "").split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" "));
  assert.ok(description.length > 20, "Chart needs a textual description.");
  assert.equal(await page.getByRole("heading", { name: /^What the .+ does$/ }).count(), 0, "The detailed guide should replace repeated introductory sections.");
  assert.equal(await page.getByRole("heading", { name: /FAQs$/ }).count(), 1, "Keep the existing FAQs available.");
  if (name.endsWith("mobile")) {
    const table = page.locator("article table");
    const accessible = await table.evaluate((element) => {
      const container = element.parentElement;
      container.scrollLeft = container.scrollWidth;
      return { moved: container.scrollLeft > 0, exampleRight: element.querySelector("thead th:last-child").getBoundingClientRect().right, containerRight: container.getBoundingClientRect().right };
    });
    assert.ok(accessible.moved && accessible.exampleRight <= accessible.containerRight + 1, "Mobile readers must be able to scroll to the glossary examples.");
    await table.locator("..").screenshot({ path: path.join(output, `${name}-glossary.png`) });
    await table.evaluate((element) => { element.parentElement.scrollLeft = 0; });
    await page.evaluate(() => scrollTo(0, 0));
  }
  await page.screenshot({ path: path.join(output, `${name}-full.png`), fullPage: true });
  await page.screenshot({ path: path.join(output, `${name}-viewport.png`) });
}

async function percentage(page, size) {
  await page.goto(`${origin}/calculators/percentage-calculator`, { waitUntil: "networkidle" });
  await page.locator("#percentage-calculator-number").fill("1500");
  await page.locator("#percentage-calculator-percentage").fill("20");
  await calculate(page);
  await checkResult(page, "300");
  const chart = page.getByRole("region", { name: "Percentage breakdown" });
  assert.match(await chart.textContent(), /20% of 1,500 is 300/);
  await checkLayoutAndCapture(page, `percentage-${size}`);
  await page.locator("#percentage-calculator-percentage").fill("50");
  assert.match(await chart.textContent(), /20% of 1,500 is 300/, "Unsubmitted edits must not silently change the chart.");
  await calculate(page);
  await checkResult(page, "750");
  assert.match(await chart.textContent(), /50% of 1,500 is 750/);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await chart.count(), 0, "Reset must clear the chart.");
}

async function vat(page, size) {
  await page.goto(`${origin}/calculators/vat-calculator`, { waitUntil: "networkidle" });
  const amount = page.locator("#vat-calculator-amount");
  const rate = page.locator("#vat-calculator-vatRate");
  const mode = page.getByLabel("VAT operation", { exact: false });
  await amount.fill("100");
  await rate.selectOption("20");
  await mode.selectOption("add");
  await calculate(page);
  await checkResult(page, "£120.00");
  const chart = page.getByRole("region", { name: "Total cost breakdown" });
  assert.match(await chart.textContent(), /£100\.00/);
  assert.match(await chart.textContent(), /£20\.00/);
  await checkLayoutAndCapture(page, `vat-${size}`);
  await amount.fill("120");
  await mode.selectOption("remove");
  await calculate(page);
  await checkResult(page, "£100.00");
  await checkResult(page, "£20.00");
  await mode.selectOption("add");
  await amount.fill("80");
  await rate.selectOption("custom");
  await page.locator("#vat-calculator-customVatRate").fill("12.5");
  await calculate(page);
  await checkResult(page, "£90.00");
  await rate.selectOption("0");
  assert.equal(await page.locator("#vat-calculator-customVatRate").count(), 0);
  await calculate(page);
  await checkResult(page, "£0.00");
  await amount.fill("0");
  await calculate(page);
  assert.match(await chart.textContent(), /total is zero/);
  assert.equal(await chart.getByRole("img").count(), 0);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await chart.count(), 0);
}

async function tip(page, size) {
  await page.goto(`${origin}/calculators/tip-calculator`, { waitUntil: "networkidle" });
  await page.locator("#tip-calculator-billAmount").fill("120");
  await page.locator("#tip-calculator-tipPercentage").fill("12.5");
  const people = page.locator("#tip-calculator-numberOfPeople");
  await people.fill("3");
  await calculate(page);
  await checkResult(page, "£15.00");
  await checkResult(page, "£135.00");
  await checkResult(page, "£45.00");
  await checkLayoutAndCapture(page, `tip-${size}`);
  await people.fill("2.5");
  await calculate(page);
  assert.equal(await people.evaluate((input) => input.validity.stepMismatch), true, "Fractional guests must fail native form validation.");
  await checkResult(page, "£45.00");
  await people.fill("3");
  await page.locator("#tip-calculator-billAmount").fill("120.50");
  await calculate(page);
  await checkResult(page, "£45.19");
  await page.locator("#tip-calculator-tipPercentage").fill("0");
  await page.locator("#tip-calculator-billAmount").fill("100");
  await calculate(page);
  await checkResult(page, "£33.33");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await page.getByRole("region", { name: "Total cost breakdown" }).count(), 0);
}

async function salaryToHourly(page, size) {
  await page.goto(`${origin}/calculators/salary-to-hourly-calculator`, { waitUntil: "networkidle" });
  await page.locator("#salary-to-hourly-calculator-annualSalary").fill("52000");
  await page.locator("#salary-to-hourly-calculator-hoursPerWeek").fill("40");
  await page.locator("#salary-to-hourly-calculator-weeksPerYear").fill("52");
  await calculate(page);
  await checkResult(page, "£25.00");
  const chart = page.getByRole("region", { name: "Pay schedule comparison" });
  assert.match(await chart.textContent(), /£26,000\.00/);
  await checkLayoutAndCapture(page, `salary-to-hourly-${size}`);
  await page.locator("#salary-to-hourly-calculator-hoursPerWeek").fill("20");
  await calculate(page);
  await checkResult(page, "£50.00");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await chart.count(), 0);
}

async function hourlyToSalary(page, size) {
  await page.goto(`${origin}/calculators/hourly-to-salary-calculator`, { waitUntil: "networkidle" });
  await page.locator("#hourly-to-salary-calculator-hourlyRate").fill("20");
  await page.locator("#hourly-to-salary-calculator-hoursPerWeek").fill("35");
  await page.locator("#hourly-to-salary-calculator-weeksPerYear").fill("50");
  await calculate(page);
  await checkResult(page, "£700.00");
  await checkResult(page, "£2,916.67");
  await checkResult(page, "£35,000.00");
  await checkLayoutAndCapture(page, `hourly-to-salary-${size}`);
  await page.locator("#hourly-to-salary-calculator-hourlyRate").fill("12.50");
  await page.locator("#hourly-to-salary-calculator-hoursPerWeek").fill("20");
  await page.locator("#hourly-to-salary-calculator-weeksPerYear").fill("52");
  await calculate(page);
  await checkResult(page, "£13,000.00");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await page.getByRole("region", { name: "Pay schedule comparison" }).count(), 0);
}

async function savings(page, size) {
  await page.goto(`${origin}/calculators/savings-calculator`, { waitUntil: "networkidle" });
  await page.locator("#savings-calculator-startingSavings").fill("1000");
  await page.locator("#savings-calculator-monthlyDeposit").fill("100");
  await page.locator("#savings-calculator-annualInterestRate").fill("3");
  await page.locator("#savings-calculator-years").fill("5");
  await calculate(page);
  await checkResult(page, "£7,626.29");
  await checkResult(page, "£7,000.00");
  await page.getByText("Annual savings breakdown", { exact: true }).click();
  const chart = page.getByRole("region", { name: "Savings projection" });
  assert.equal(await chart.locator("tbody tr").count(), 6);
  const labelSize = await chart.locator("svg").evaluate((svg) => {
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    return Math.min(...Array.from(svg.querySelectorAll("text"), (label) => parseFloat(getComputedStyle(label).fontSize) * scale));
  });
  assert.ok(labelSize >= 12, `Savings axis labels must remain readable; rendered size was ${labelSize}px.`);
  await checkLayoutAndCapture(page, `savings-${size}`);
  await page.locator("#savings-calculator-monthlyDeposit").fill("0");
  await page.locator("#savings-calculator-annualInterestRate").fill("5");
  await page.locator("#savings-calculator-years").fill("1");
  await page.locator("#savings-calculator-rateType").selectOption("aer");
  await calculate(page);
  await checkResult(page, "£1,050.00");
  await page.locator("#savings-calculator-annualInterestRate").fill("0");
  await calculate(page);
  await checkResult(page, "£0.00");
  await page.locator("#savings-calculator-years").fill("1.5");
  await calculate(page);
  assert.equal(await page.locator("#savings-calculator-years").evaluate((input) => input.validity.stepMismatch), true);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await chart.count(), 0);
  assert.equal(await page.locator("#savings-calculator-rateType").inputValue(), "nominal");
}

const phaseOne = require("./check-phase-one.cjs")({ origin, output });

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const serverLog = fs.createWriteStream(path.join(output, "server.log"));
  const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", "3000"], {
    cwd: root, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"]
  });
  server.stdout.pipe(serverLog, { end: false });
  server.stderr.pipe(serverLog, { end: false });
  let browser;
  const results = [];
  try {
    await waitForServer(server);
    browser = await playwright.chromium.launch();
    for (const viewport of [{ name: "desktop", width: 1440, height: 1000 }, { name: "mobile", width: 390, height: 844 }]) {
      for (const [name, check] of Object.entries({ percentage, vat, tip, salaryToHourly, hourlyToSalary, savings, ...phaseOne })) {
        const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, locale: "en-GB", timezoneId: "Europe/London", reducedMotion: "reduce" });
        // Keep preview traffic local so automated checks do not send analytics events.
        await context.route("**/*", (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.fulfill({ status: 204, body: "" }));
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        try {
          await check(page, viewport.name);
          assert.deepEqual(errors, [], "No uncaught browser errors should occur.");
          results.push({ calculator: name, viewport: viewport.name, passed: true });
          console.log(`PASS ${name} (${viewport.name})`);
        } catch (error) {
          results.push({ calculator: name, viewport: viewport.name, passed: false, error: error.stack });
          await page.screenshot({ path: path.join(output, `${name}-${viewport.name}-failure.png`), fullPage: true }).catch(() => {});
          console.error(`FAIL ${name} (${viewport.name}): ${error.stack}`);
        } finally {
          await context.close();
        }
      }
    }
    assert.equal(results.filter((result) => !result.passed).length, 0, "Browser checks failed; see browser-results artifacts.");
  } finally {
    fs.writeFileSync(path.join(output, "results.json"), JSON.stringify(results, null, 2));
    if (browser) await browser.close();
    server.kill();
    serverLog.end();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
