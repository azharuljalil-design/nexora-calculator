const assert = require("node:assert/strict");
const path = require("node:path");
const fixtures = [...require("./phase-one-fixtures.json"), ...require("./phase-two-fixtures.json"), ...require("./phase-three-fixtures.json"), ...require("./phase-four-fixtures.json")];

module.exports = function phaseOneChecks({ origin, output }) {
  return Object.fromEntries(fixtures.map(fixture => [fixture.slug, async (page, size) => {
    await page.clock.install({ time: new Date("2026-11-30T12:00:00Z") });
    await page.goto(`${origin}/calculators/${fixture.slug}`, {waitUntil:"networkidle"});
    for (const [key,value] of Object.entries(fixture.values)) {
      const input = page.locator(`#${fixture.prefix || fixture.slug}-${key}`);
      if (await input.evaluate(el=>el.tagName === "SELECT")) await input.selectOption(value);
      else await input.fill(value);
    }
    const submit = () => page.getByRole("button",{name:fixture.button || "Calculate",exact:true}).click();
    await submit();
    if (fixture.expected) for (const [key,value] of Object.entries(fixture.expected)) {
      const output = page.locator(`[data-result-key="${key}"] [data-result-value]`);
      await output.waitFor();
      assert.equal((await output.textContent()).trim(),value,`${fixture.slug}: ${key}`);
    }
    if (fixture.text) {
      // Scope expected amounts to the calculator, excluding matching article examples.
      const client = page.locator('[data-phase-one-calculator]');
      await client.getByText(fixture.text,{exact:true}).first().waitFor();
    }
    const guide = page.locator('[data-phase-one-guide]');
    await guide.waitFor();
    assert.equal(await guide.locator('[data-visual-policy]').count(),1);
    assert.ok(await guide.locator('a[href^="https://"]').count()>0);
    if(fixture.chart) {
      const chart = page.getByRole("region",{name:fixture.chart,exact:true});
      await chart.waitFor();
      assert.ok((await chart.getByRole("img").getAttribute("aria-label")).length>40);
    }
    const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert.ok(layout.width<=layout.viewport+1,`${fixture.slug}: horizontal page overflow ${layout.width}/${layout.viewport}`);
    if(size === "mobile") {
      const table=guide.locator('table');
      assert.equal(await table.evaluate(el=>{const p=el.parentElement;p.scrollLeft=p.scrollWidth;return el.querySelector('thead th:last-child').getBoundingClientRect().right<=p.getBoundingClientRect().right+1;}),true,"Glossary's last column must be reachable on mobile");
      await table.evaluate(el=>el.parentElement.scrollLeft=0);
    }
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:path.join(output,`${fixture.slug}-${size}-full.png`),fullPage:true});
    await page.screenshot({path:path.join(output,`${fixture.slug}-${size}-viewport.png`)});
    const value = key=>page.locator(`[data-result-key="${key}"] [data-result-value]`);
    if (fixture.invalid) {
      const input = page.locator('#' + fixture.slug + '-' + fixture.invalid.input);
      await input.fill(fixture.invalid.value);
      await submit();
      assert.equal(await input.evaluate(el => el.validity.valid), false);
      await page.getByRole("button", { name: "Reset", exact: true }).click();
      assert.equal(await page.locator('[data-result-value]').count(), 0);
    }
    if(fixture.slug === "time-duration-calculator") {
      await page.locator('#time-duration-calculator-timeBasis').selectOption('device');await submit();
      assert.equal(await value('totalMinutes').textContent(),'120',"UK daylight-saving elapsed minutes");
    }
    if(fixture.slug === "unit-converter") {
      await page.locator('#unit-converter-category').selectOption('temperature');
      assert.equal(await page.locator('#unit-converter-fromUnit').inputValue(),'celsius');
      assert.equal(await page.locator('#unit-converter-toUnit').inputValue(),'fahrenheit');
      await page.locator('#unit-converter-value').fill('0');await submit();
      assert.equal(await value('convertedValue').textContent(),'32');
      await page.locator('#unit-converter-value').fill('-274');await submit();
      await page.getByRole('alert').filter({hasText:'absolute zero'}).waitFor();
    }
    if(fixture.slug === "bmi-calculator") {
      await page.locator('#bmi-calculator-unitSystem').selectOption('uk');
      for(const [key,val] of Object.entries({heightFeet:'5',heightInches:'7',weightStone:'11'})) await page.locator(`#bmi-calculator-${key}`).fill(val);
      await submit();assert.equal(await value('bmi').textContent(),'24.1');
      await page.locator('#bmi-calculator-age').fill('17');await submit();
      assert.equal(await page.locator('#bmi-calculator-age').evaluate(el=>el.validity.rangeUnderflow),true);
    }
    if(fixture.slug === "standard-deviation-calculator") {
      await page.locator('#standard-deviation-calculator-listOfNumbers').fill('2,bad,4');await submit();
      await page.getByRole('alert').filter({hasText:'Every entry'}).waitFor();
      await page.locator('#standard-deviation-calculator-listOfNumbers').fill('1');
      await page.locator('#standard-deviation-calculator-mode').selectOption('sample');await submit();
      await page.getByRole('alert').filter({hasText:'at least two'}).waitFor();
    }
    if(fixture.slug === "fraction-calculator") {
      await page.locator('#fraction-calculator-fraction2').fill('1/0');await submit();
      await page.getByRole('alert').filter({hasText:/denominator|zero/i}).first().waitFor();
    }
    if(fixture.slug === "scientific-calculator") {
      await page.locator('#scientific-calculator-expression').fill('1/0');await submit();
      await page.getByRole('alert').first().waitFor();
    }
    if(fixture.slug === "grade-calculator") {
      await page.locator('#grade-calculator-completedWeight').fill('60');await submit();
      await page.getByRole('alert').filter({hasText:'add to 100%'}).waitFor();
    }
    if(fixture.slug === "income-tax-calculator") {
      await page.locator('#income-tax-calculator-region').selectOption('Scotland');await submit();
      await page.locator('[data-phase-one-calculator]').getByText('£43,607.35',{exact:true}).first().waitFor();
    }
  }]));
};
