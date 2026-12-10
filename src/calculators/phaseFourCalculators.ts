import { dailyLife, dateTime, conversions, financial, gbp, percent, unit, type Reference } from "./phaseThreeDefinition";
import { definition, numberInput } from "./phaseTwoDefinition";

const context: Record<string, { background: string; source: Reference }> = {
  [financial]: {
    background: "Monthly and annual budgeting makes costs on different billing schedules easier to compare.",
    source: ["MoneyHelper – Budget planner","https://www.moneyhelper.org.uk/en/everyday-money/budgeting/budget-planner"]
  },
  [dailyLife]: {
    background: "Material estimates start with measured dimensions and the coverage stated by the supplier.",
    source: ["OpenStax – Area and geometry","https://openstax.org/books/prealgebra-2e/pages/9-3-use-properties-of-angles-triangles-and-the-pythagorean-theorem"]
  },
  [dateTime]: {
    background: "Planning with a consistent time basis helps compare schedules and repeated journeys.",
    source: ["BIPM – SI Brochure","https://www.bipm.org/en/publications/si-brochure"]
  },
  [conversions]: {
    background: "Named UK imperial and metric units use fixed conversion factors. Converting changes the unit used to express a measurement.",
    source: ["NIST – Unit conversion factors","https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8"]
  },
};
const energyContext = {
  background: "UK energy bills express consumption in kilowatt-hours. Equipment ratings and tariffs describe different parts of an energy estimate.",
  source: ["Energy Saving Trust – Home energy advice","https://energysavingtrust.org.uk/energy-at-home/"] as Reference
};

// A decimal input can put an exact positive count just to either side of an integer.
function snapWholeCount(value: number) {
  const nearest = Math.round(value);
  return nearest > 0 && Math.abs(value - nearest) <= 4 * Number.EPSILON * nearest
    ? nearest
    : value;
}

function roundUpCount(value: number) {
  return Math.ceil(snapWholeCount(value));
}

function field(key: string, label: string, sample: number, min = 0, max = 1e9, whole = false) {
  return { input: numberInput(key, label, min, max, whole ? 1 : undefined), sample };
}

function estimate(
  slug: string, name: string, category: string, label: string, resultUnit: string,
  fields: ReturnType<typeof field>[], calculate: (...inputs: number[]) => number | null,
  method: string, limits: string, expected: string, related: string, source?: Reference
) {
  const { background, source: defaultSource } = related === "electricity-cost-calculator"
    ? energyContext
    : context[category];
  const format = (result: number) => resultUnit === "£"
    ? gbp(result)
    : resultUnit === "%" ? percent(result) : unit(result, resultUnit);
  const exampleValues = Object.fromEntries(fields.map(({ input, sample }) => [input.name, String(sample)]));
  const exampleInputs = fields.map(({ input, sample }) => `${input.label} = ${sample}`).join(", ");
  return definition(
    slug, name, category, `Calculate ${label.toLowerCase()} from your own figures. ${method}`,
    fields.map(({ input }) => input),
    values => {
      const result = calculate(...fields.map(({ input }) => Number(values[input.name])));
      return result === null ? "No break-even distance at the entered running costs." : format(result);
    },
    label, background, method,
    fields.map(({ input, sample }) => [input.label, `The value entered for ${input.label.toLowerCase()}.`, String(sample)]),
    { values: exampleValues, expected, text: `With ${exampleInputs}, the result is ${expected}. ${method}` },
    limits, [source ?? defaultSource], [related]
  );
}

export const phaseFourDefinitions = [
  estimate(
    "council-tax-instalment-calculator", "Council Tax Instalment Calculator", financial, "Council tax per instalment", "£",
    [
      field("amountOutstanding", "Amount outstanding (£)", 1200),
      field("equalInstalments", "Equal instalments", 10, 1, 1000000, true),
    ],
    (amountOutstanding, equalInstalments) => amountOutstanding / equalInstalments,
    "Divide the outstanding balance by the number of instalments.",
    "Check your bill for smaller or larger first instalments.",
    "£120.00", "monthly-budget-calculator", ["GOV.UK – Paying your Council Tax bill","https://www.gov.uk/council-tax/paying-your-bill"]
  ),

  estimate(
    "annual-insurance-cost-calculator", "Annual Insurance Cost Calculator", financial, "Total insurance paid in a year", "£",
    [
      field("upfrontPayment", "Upfront payment (£)", 50),
      field("instalment", "Instalment (£)", 30),
      field("remainingInstalments", "Remaining instalments", 11, 1, 1000000, true),
    ],
    (upfrontPayment, instalment, remainingInstalments) => upfrontPayment + instalment * remainingInstalments,
    "Add the upfront payment to the sum of the remaining instalments.",
    "Enter each payment once and include any fees in the applicable payment.",
    "£380.00", "monthly-budget-calculator"
  ),

  estimate(
    "car-running-cost-calculator", "Car Running Cost Calculator", financial, "Annual running cost", "£",
    [
      field("insuranceAndVehicleTax", "Insurance and vehicle tax (£)", 750),
      field("maintenanceAndMot", "Maintenance and MOT (£)", 450),
      field("fuelOrCharging", "Fuel or charging (£)", 1000),
      field("parkingAndTolls", "Parking and tolls (£)", 300),
    ],
    (insuranceAndVehicleTax, maintenanceAndMot, fuelOrCharging, parkingAndTolls) => insuranceAndVehicleTax + maintenanceAndMot + fuelOrCharging + parkingAndTolls,
    "Add the four annual running cost totals.",
    "Purchase price, depreciation and car finance are outside this running-cost estimate.",
    "£2,500.00", "monthly-budget-calculator", ["MoneyHelper – Costs of buying and running a car","https://www.moneyhelper.org.uk/en/everyday-money/buying-and-running-a-car/how-to-find-the-right-car-for-your-budget"]
  ),

  estimate(
    "car-depreciation-per-mile-calculator", "Car Depreciation per Mile Calculator", financial, "Depreciation per mile", "p/mile",
    [
      field("purchasePrice", "Purchase price (£)", 10000),
      field("resaleValue", "Resale value (£)", 7000),
      field("milesDriven", "Miles driven", 15000, 0.000001, 1e9),
    ],
    (purchasePrice, resaleValue, milesDriven) => (purchasePrice - resaleValue) * 100 / milesDriven,
    "Subtract resale value from purchase price, then divide by miles and convert pounds to pence.",
    "A negative result represents a gain in value. Running costs are separate.",
    "20 p/mile", "monthly-budget-calculator"
  ),

  estimate(
    "commute-season-ticket-break-even-calculator", "Commute Season Ticket Break-even Calculator", financial, "Break-even return trips", "trips",
    [
      field("seasonTicketPrice", "Season ticket price (£)", 240),
      field("individualReturnFare", "Individual return fare (£)", 12, 0.000001, 1e9),
    ],
    (seasonTicketPrice, individualReturnFare) => roundUpCount(seasonTicketPrice / individualReturnFare),
    "Divide the season ticket price by the individual return fare and round up to a whole trip.",
    "Use fares for the same route, time restrictions and travel period.",
    "20 trips", "monthly-budget-calculator"
  ),

  estimate(
    "subscription-annual-cost-calculator", "Subscription Annual Cost Calculator", financial, "Annual subscription spend", "£",
    [
      field("weeklySubscriptions", "Weekly subscriptions (£)", 5),
      field("monthlySubscriptions", "Monthly subscriptions (£)", 15),
      field("annualSubscriptions", "Annual subscriptions (£)", 20),
    ],
    (weeklySubscriptions, monthlySubscriptions, annualSubscriptions) => 52 * weeklySubscriptions + 12 * monthlySubscriptions + annualSubscriptions,
    "Multiply weekly costs by 52 and monthly costs by 12, then add annual costs.",
    "Treat the 52-week result as an annual budget. Renewal dates and price changes can affect actual cash flow.",
    "£460.00", "monthly-budget-calculator"
  ),

  estimate(
    "childcare-out-of-pocket-cost-calculator", "Childcare Out-of-pocket Cost Calculator", financial, "Monthly childcare spend", "£",
    [
      field("billableHoursPerWeek", "Billable hours per week", 20),
      field("hourlyRate", "Hourly rate (£)", 7),
      field("weeksChargedPerYear", "Weeks charged per year", 48, 1, 1000000, true),
      field("annualCostContributions", "Annual cost contributions (£)", 1200),
    ],
    (billableHoursPerWeek, hourlyRate, weeksChargedPerYear, annualCostContributions) => Math.max(0,billableHoursPerWeek * hourlyRate * weeksChargedPerYear - annualCostContributions) / 12,
    "Multiply hours, hourly rate and charged weeks. Subtract annual contributions, floor at zero and divide by 12.",
    "Enter your confirmed billable hours and contributions. This is a budget averaged over 12 months.",
    "£460.00", "monthly-budget-calculator"
  ),

  estimate(
    "petrol-versus-diesel-break-even-calculator", "Petrol versus Diesel Break-even Calculator", financial, "Break-even distance", "miles",
    [
      field("extraDieselPurchasePrice", "Extra diesel purchase price (£)", 800),
      field("petrolCost", "Petrol cost (p/mile)", 18),
      field("dieselCost", "Diesel cost (p/mile)", 14),
    ],
    (extraDieselPurchasePrice, petrolCost, dieselCost) => petrolCost > dieselCost ? roundUpCount(100 * extraDieselPurchasePrice / (petrolCost - dieselCost)) : extraDieselPurchasePrice === 0 ? 0 : null,
    "Divide the extra upfront price in pence by the saving per mile and round up.",
    "Costs per mile stay constant. If diesel has an upfront premium and does not save per mile, there is no break-even distance.",
    "20000 miles", "monthly-budget-calculator"
  ),

  estimate(
    "regular-saver-interest-estimate-calculator", "Regular Saver Interest Estimate Calculator", financial, "Estimated gross interest", "£",
    [
      field("monthlyDeposit", "Monthly deposit (£)", 200),
      field("annualRate", "Annual rate (%)", 6),
      field("numberOfDeposits", "Number of deposits", 12, 1, 1000000, true),
    ],
    (monthlyDeposit, annualRate, numberOfDeposits) => monthlyDeposit * annualRate / 100 * numberOfDeposits * (numberOfDeposits + 1) / 24,
    "For beginning-of-month deposits, multiply the monthly simple interest on one deposit by the sum of months each deposit is held.",
    "This uses simple monthly accrual. Accounts can accrue interest daily and apply different payment rules.",
    "£78.00", "monthly-budget-calculator"
  ),

  estimate(
    "paving-slab-quantity-calculator", "Paving Slab Quantity Calculator", dailyLife, "Slabs to buy", "slabs",
    [
      field("pavingArea", "Paving area (m²)", 12),
      field("slabLength", "Slab length (mm)", 600, 0.000001, 1e9),
      field("slabWidth", "Slab width (mm)", 400, 0.000001, 1e9),
      field("extraMaterial", "Extra material (%)", 10),
    ],
    (pavingArea, slabLength, slabWidth, extraMaterial) => roundUpCount(pavingArea * (100 + extraMaterial) * 1e4 / (slabLength * slabWidth)),
    "Divide the paving area including extra material by the area of one slab and round up.",
    "Dry layout and joint widths can change this area estimate.",
    "55 slabs", "area-converter"
  ),

  estimate(
    "block-paving-quantity-calculator", "Block Paving Quantity Calculator", dailyLife, "Pavers to buy", "blocks",
    [
      field("pavedArea", "Paved area (m²)", 20),
      field("blockLength", "Block length (mm)", 200, 0.000001, 1e9),
      field("blockWidth", "Block width (mm)", 100, 0.000001, 1e9),
      field("extraMaterial", "Extra material (%)", 5),
    ],
    (pavedArea, blockLength, blockWidth, extraMaterial) => roundUpCount(pavedArea * (100 + extraMaterial) * 1e4 / (blockLength * blockWidth)),
    "Divide the area including extra material by the face area of one block and round up.",
    "Use effective laid dimensions if the supplier includes joints in its coverage.",
    "1050 blocks", "area-converter"
  ),

  estimate(
    "turf-roll-quantity-calculator", "Turf Roll Quantity Calculator", dailyLife, "Turf rolls to buy", "rolls",
    [
      field("lawnArea", "Lawn area (m²)", 30),
      field("areaPerRoll", "Area per roll (m²)", 1, 0.000001, 1e9),
      field("extraForCuts", "Extra for cuts (%)", 5),
    ],
    (lawnArea, areaPerRoll, extraForCuts) => roundUpCount(lawnArea * (100 + extraForCuts) / (100 * areaPerRoll)),
    "Increase lawn area for cuts, divide by the area per roll and round up.",
    "Curves, narrow strips and roll size can increase offcuts.",
    "32 rolls", "area-converter", ["RHS – Laying turf","https://www.rhs.org.uk/lawns/lawns-from-turf"]
  ),

  estimate(
    "lawn-grass-seed-calculator", "Lawn Grass Seed Calculator", dailyLife, "Grass seed required", "kg",
    [
      field("lawnArea", "Lawn area (m²)", 80),
      field("seedRate", "Seed rate (g/m²)", 35),
    ],
    (lawnArea, seedRate) => lawnArea * seedRate / 1000,
    "Multiply lawn area by the seed rate and divide by 1,000 to convert grams to kilograms.",
    "Use your supplier’s rate for the seed mix and sowing method.",
    "2.8 kg", "area-converter"
  ),

  estimate(
    "hedge-plant-quantity-calculator", "Hedge Plant Quantity Calculator", dailyLife, "Plants to buy", "plants",
    [
      field("hedgeLength", "Hedge length (m)", 12, 0.000001),
      field("spacing", "Spacing (cm)", 60, 0.000001, 1e9),
      field("numberOfRows", "Number of rows", 2, 1, 1000000, true),
    ],
    (hedgeLength, spacing, numberOfRows) => (Math.floor(snapWholeCount(hedgeLength * 100 / spacing)) + 1) * numberOfRows,
    "Count the first plant and each full spacing interval, then multiply by the number of rows.",
    "Starts each row with a plant at its beginning. Staggered rows and end setbacks need their own layout.",
    "42 plants", "area-converter"
  ),

  estimate(
    "raised-bed-fill-calculator", "Raised Bed Fill Calculator", dailyLife, "Fill volume", "litres",
    [
      field("internalLength", "Internal length (m)", 2),
      field("internalWidth", "Internal width (m)", 1),
      field("fillDepth", "Fill depth (cm)", 30),
    ],
    (internalLength, internalWidth, fillDepth) => internalLength * internalWidth * fillDepth * 10,
    "Multiply internal length by width and depth in metres, then convert cubic metres to litres.",
    "Use the intended fill depth. Add any allowance for settling to your order separately.",
    "600 litres", "area-converter"
  ),

  estimate(
    "loft-insulation-top-up-calculator", "Loft Insulation Top-up Calculator", dailyLife, "Additional insulation volume", "m³",
    [
      field("loftFloorArea", "Loft floor area (m²)", 50),
      field("existingDepth", "Existing depth (mm)", 100),
      field("targetDepth", "Target depth (mm)", 270),
    ],
    (loftFloorArea, existingDepth, targetDepth) => loftFloorArea * Math.max(0,targetDepth - existingDepth) / 1000,
    "Subtract existing depth from target depth, floor at zero, convert to metres and multiply by area.",
    "Enter the target for your own material and installation. Use supplier pack coverage when ordering.",
    "8.5 m³", "area-converter"
  ),

  estimate(
    "skirting-board-length-calculator", "Skirting Board Length Calculator", dailyLife, "Skirting length to buy", "m",
    [
      field("roomLength", "Room length (m)", 5),
      field("roomWidth", "Room width (m)", 4),
      field("totalDoorOpeningWidth", "Total door opening width (m)", 1),
      field("extraMaterial", "Extra material (%)", 10),
    ],
    (roomLength, roomWidth, totalDoorOpeningWidth, extraMaterial) => Math.max(0,2 * (roomLength + roomWidth) - totalDoorOpeningWidth) * (1 + extraMaterial / 100),
    "Subtract total doorway width from the rectangular perimeter, floor at zero and then add the percentage allowance.",
    "Measure irregular walls separately. The result is total length before rounding up to available stock.",
    "18.7 m", "area-converter"
  ),

  estimate(
    "plasterboard-sheet-quantity-calculator", "Plasterboard Sheet Quantity Calculator", dailyLife, "Sheets to buy", "sheets",
    [
      field("surfaceArea", "Surface area (m²)", 24),
      field("sheetLength", "Sheet length (mm)", 2400, 0.000001, 1e9),
      field("sheetWidth", "Sheet width (mm)", 1200, 0.000001, 1e9),
      field("extraMaterial", "Extra material (%)", 10),
    ],
    (surfaceArea, sheetLength, sheetWidth, extraMaterial) => roundUpCount(surfaceArea * (100 + extraMaterial) * 1e4 / (sheetLength * sheetWidth)),
    "Add a cutting allowance to the surface area, divide by sheet area and round up.",
    "Sheet layout, joint positions and opening sizes can affect how many whole sheets you need.",
    "10 sheets", "area-converter"
  ),

  estimate(
    "gutter-fall-calculator", "Gutter Fall Calculator", dailyLife, "Vertical drop", "mm",
    [
      field("gutterRun", "Gutter run (m)", 8),
      field("chosenFall", "Chosen fall (mm per m)", 3),
    ],
    (gutterRun, chosenFall) => gutterRun * chosenFall,
    "Multiply the run in metres by the chosen drop in millimetres per metre.",
    "Use the fall specified for your gutter system and installation.",
    "24 mm", "area-converter"
  ),

  estimate(
    "garden-watering-time-calculator", "Garden Watering Time Calculator", dailyLife, "Watering time", "min",
    [
      field("area", "Area (m²)", 40),
      field("targetWateringDepth", "Target watering depth (mm)", 5),
      field("deliveredFlow", "Delivered flow (L/min)", 10, 0.000001, 1e9),
    ],
    (area, targetWateringDepth, deliveredFlow) => area * targetWateringDepth / deliveredFlow,
    "One millimetre on one square metre equals one litre. Multiply area by depth and divide by delivered flow.",
    "Assumes even coverage and steady flow. Account for rain, runoff and system losses separately.",
    "20 min", "area-converter"
  ),

  estimate(
    "compost-bag-quantity-calculator", "Compost Bag Quantity Calculator", dailyLife, "Bags to buy", "bags",
    [
      field("area", "Area (m²)", 10),
      field("compostDepth", "Compost depth (cm)", 4),
      field("bagCapacity", "Bag capacity (L)", 50, 0.000001, 1e9),
    ],
    (area, compostDepth, bagCapacity) => roundUpCount(area * compostDepth * 10 / bagCapacity),
    "Convert the area and layer depth to litres, divide by the bag capacity and round up.",
    "The estimate assumes even depth and the full stated capacity of each bag.",
    "8 bags", "area-converter"
  ),

  estimate(
    "led-lighting-savings-calculator", "LED Lighting Savings Calculator", dailyLife, "Annual electricity cost saving", "£",
    [
      field("oldLampPower", "Old lamp power (W)", 50),
      field("newLampPower", "New lamp power (W)", 8),
      field("lamps", "Lamps", 6, 1, 1000000, true),
      field("hoursUsedPerYear", "Hours used per year", 1000),
      field("tariff", "Tariff (p/kWh)", 25),
    ],
    (oldLampPower, newLampPower, lamps, hoursUsedPerYear, tariff) => (oldLampPower - newLampPower) * lamps * hoursUsedPerYear * tariff / 100000,
    "Multiply the wattage difference by lamps and annual hours, convert to kWh, then apply the tariff.",
    "Compare lamps with suitable light output and use your actual tariff. Negative savings mean higher running cost.",
    "£63.00", "electricity-cost-calculator"
  ),

  estimate(
    "dehumidifier-running-cost-calculator", "Dehumidifier Running Cost Calculator", dailyLife, "Dehumidifier running cost", "£",
    [
      field("activePower", "Active power (W)", 250),
      field("runningHours", "Running hours", 8),
      field("tariff", "Tariff (p/kWh)", 28),
    ],
    (activePower, runningHours, tariff) => activePower * runningHours * tariff / 100000,
    "Multiply watts by active running hours, divide by 1,000 and apply the electricity tariff.",
    "Use active compressor hours or measured average watts. Standby charges are excluded.",
    "£0.56", "electricity-cost-calculator"
  ),

  estimate(
    "tumble-dryer-cost-per-load-calculator", "Tumble Dryer Cost per Load Calculator", dailyLife, "Electricity cost per load", "£",
    [
      field("measuredEnergyPerCycle", "Measured energy per cycle (kWh)", 2.5),
      field("tariff", "Tariff (p/kWh)", 28),
    ],
    (measuredEnergyPerCycle, tariff) => measuredEnergyPerCycle * tariff / 100,
    "Multiply the cycle energy by the electricity price in pounds per kWh.",
    "Energy per load varies with programme, load size and starting moisture.",
    "£0.70", "electricity-cost-calculator"
  ),

  estimate(
    "heat-pump-electricity-use-calculator", "Heat Pump Electricity Use Calculator", dailyLife, "Estimated electricity needed", "kWh",
    [
      field("heatDelivered", "Heat delivered (kWh)", 12000),
      field("seasonalPerformanceFactor", "Seasonal performance factor", 3, 0.000001, 1e9),
    ],
    (heatDelivered, seasonalPerformanceFactor) => heatDelivered / seasonalPerformanceFactor,
    "Divide the heat delivered by the ratio of delivered heat to electricity used.",
    "Use a performance factor for the same period and system boundary as the entered heat demand.",
    "4000 kWh", "gas-meter-to-kwh-calculator", ["Energy Saving Trust – Heat pump performance","https://energysavingtrust.org.uk/advice/in-depth-guide-to-heat-pumps/"]
  ),

  estimate(
    "boiler-fuel-demand-calculator", "Boiler Fuel Demand Calculator", dailyLife, "Estimated fuel energy", "kWh",
    [
      field("usefulHeatDelivered", "Useful heat delivered (kWh)", 8500),
      field("efficiency", "Efficiency (%)", 85, 0.01, 100),
    ],
    (usefulHeatDelivered, efficiency) => 100 * usefulHeatDelivered / efficiency,
    "Divide useful heat by efficiency expressed as a decimal fraction.",
    "Match the efficiency and fuel figures to the same energy basis. Auxiliary electricity is separate.",
    "10000 kWh", "electricity-cost-calculator"
  ),

  estimate(
    "wall-heat-loss-calculator", "Wall Heat Loss Calculator", dailyLife, "Steady-state wall heat loss", "W",
    [
      field("wallArea", "Wall area (m²)", 20),
      field("uValue", "U-value (W/m²K)", 0.3),
      field("temperatureDifference", "Temperature difference (°C)", 15),
    ],
    (wallArea, uValue, temperatureDifference) => wallArea * uValue * temperatureDifference,
    "Multiply wall area by U-value and the indoor-to-outdoor temperature difference.",
    "One wall only. Ventilation, thermal bridges and other fabric are separate.",
    "90 W", "electricity-cost-calculator"
  ),

  estimate(
    "solar-export-earnings-calculator", "Solar Export Earnings Calculator", dailyLife, "Estimated export payments", "£",
    [
      field("meteredExport", "Metered export (kWh)", 900),
      field("exportRate", "Export rate (p/kWh)", 15),
    ],
    (meteredExport, exportRate) => meteredExport * exportRate / 100,
    "Multiply exported energy by the export rate in pounds per kWh.",
    "Use exported energy and the tariff for the same period. Split the calculation where rates change.",
    "£135.00", "electricity-cost-calculator"
  ),

  estimate(
    "solar-self-consumption-calculator", "Solar Self-consumption Calculator", dailyLife, "Share of generation used on site", "%",
    [
      field("generatedEnergy", "Generated energy (kWh)", 3000, 0.000001, 1e9),
      {
        input: {
          ...numberInput("exportedEnergy", "Exported energy (kWh)"),
          validate: (value, values) => Number(value) > Number(values.generatedEnergy)
            ? "Exported energy cannot exceed generated energy." : undefined
        },
        sample: 1800
      },
    ],
    (generatedEnergy, exportedEnergy) => 100 * (generatedEnergy - exportedEnergy) / generatedEnergy,
    "Subtract export from generation and divide by generation to find the share retained on site.",
    "Use the same period and meter boundary. Export cannot exceed generation in this model, which also assumes no imported-energy re-export.",
    "40%", "electricity-cost-calculator"
  ),

  estimate(
    "home-battery-usable-capacity-calculator", "Home Battery Usable Capacity Calculator", dailyLife, "Energy delivered after losses", "kWh",
    [
      field("nominalStorage", "Nominal storage (kWh)", 10),
      field("usableShare", "Usable share (%)", 90, 0, 100),
      field("dischargeEfficiency", "Discharge efficiency (%)", 95, 0, 100),
    ],
    (nominalStorage, usableShare, dischargeEfficiency) => nominalStorage * usableShare * dischargeEfficiency / 10000,
    "Multiply nominal capacity by the usable capacity share and by discharge efficiency.",
    "If the manufacturer already states usable capacity, enter it with a 100% usable share.",
    "8.55 kWh", "electricity-cost-calculator"
  ),

  estimate(
    "off-peak-electricity-savings-calculator", "Off-peak Electricity Savings Calculator", dailyLife, "Savings on shifted electricity", "£",
    [
      field("shiftedEnergy", "Shifted energy (kWh)", 60),
      field("peakRate", "Peak rate (p/kWh)", 32),
      field("offPeakRate", "Off-peak rate (p/kWh)", 12),
    ],
    (shiftedEnergy, peakRate, offPeakRate) => shiftedEnergy * (peakRate - offPeakRate) / 100,
    "Multiply shifted energy by the difference between peak and off-peak rates.",
    "Assumes the same energy use and tariff charges elsewhere. Storage losses and tariff changes can alter total savings.",
    "£12.00", "electricity-cost-calculator"
  ),

  estimate(
    "standing-charge-cost-calculator", "Standing Charge Cost Calculator", dailyLife, "Total standing charge", "£",
    [
      field("dailyStandingCharge", "Daily standing charge (p)", 52),
      field("daysBilled", "Days billed", 30, 1, 1000000, true),
    ],
    (dailyStandingCharge, daysBilled) => dailyStandingCharge * daysBilled / 100,
    "Multiply the daily standing charge by billing days, then divide by 100.",
    "Use the rate shown on your tariff and split the period if the rate changed.",
    "£15.60", "electricity-cost-calculator"
  ),

  estimate(
    "water-butt-refill-calculator", "Water Butt Refill Calculator", dailyLife, "Collected volume", "litres",
    [
      field("roofCatchmentArea", "Roof catchment area (m²)", 12),
      field("rain", "Rain (mm)", 10),
      field("collectionEfficiency", "Collection efficiency (%)", 80, 0, 100),
      field("freeCapacity", "Free capacity (L)", 100),
    ],
    (roofCatchmentArea, rain, collectionEfficiency, freeCapacity) => Math.min(roofCatchmentArea * rain * collectionEfficiency / 100,freeCapacity),
    "Multiply rainfall by catchment area and collection efficiency, then cap at free storage capacity.",
    "Use horizontal projected catchment area and the free capacity before the rain event.",
    "96 litres", "electricity-cost-calculator"
  ),

  estimate(
    "weekly-travel-hours-calculator", "Weekly Travel Hours Calculator", dateTime, "Weekly travel time", "hours",
    [
      field("averageMinutesEachWay", "Average minutes each way", 35),
      field("travelDaysPerWeek", "Travel days per week", 4, 0, 7, true),
    ],
    (averageMinutesEachWay, travelDaysPerWeek) => 2 * averageMinutesEachWay * travelDaysPerWeek / 60,
    "Double the one-way time, multiply by travel days and convert to hours.",
    "Allows one return trip per travel day with matching journey times.",
    "4.6667 hours", "time-duration-calculator"
  ),

  estimate(
    "weekly-to-monthly-cost-calculator", "Weekly to Monthly Cost Calculator", dateTime, "Average monthly cost", "£",
    [
      field("weeklyCost", "Weekly cost (£)", 120),
    ],
    (weeklyCost) => weeklyCost * 52 / 12,
    "Multiply the weekly amount by 52 and divide by 12.",
    "Calendar months have different numbers of payment days. This is a budget average.",
    "£520.00", "time-duration-calculator"
  ),

  estimate(
    "fortnightly-pay-to-monthly-calculator", "Fortnightly Pay to Monthly Calculator", dateTime, "Average monthly gross pay", "£",
    [
      field("payPerFortnight", "Pay per fortnight (£)", 1100),
    ],
    (payPerFortnight) => payPerFortnight * 26 / 12,
    "Multiply pay per fortnight by 26 and divide by 12.",
    "Some payroll years include a 27th payday. A calendar month may contain two or three paydays.",
    "£2,383.33", "time-duration-calculator"
  ),

  estimate(
    "shift-break-deduction-calculator", "Shift Break Deduction Calculator", dateTime, "Paid shift duration", "hours",
    [
      field("elapsedShiftMinutes", "Elapsed shift minutes", 480),
      {
        input: {
          ...numberInput("unpaidMinutes", "Unpaid minutes"),
          validate: (value, values) => Number(value) > Number(values.elapsedShiftMinutes)
            ? "Unpaid minutes cannot exceed the elapsed shift." : undefined
        },
        sample: 30
      },
    ],
    (elapsedShiftMinutes, unpaidMinutes) => (elapsedShiftMinutes - unpaidMinutes) / 60,
    "Subtract unpaid minutes from elapsed minutes and divide by 60.",
    "Unpaid minutes cannot exceed the elapsed shift. Enter elapsed minutes across midnight when relevant.",
    "7.5 hours", "time-duration-calculator"
  ),

  estimate(
    "annual-commuting-distance-calculator", "Annual Commuting Distance Calculator", dateTime, "Annual commuting distance", "miles",
    [
      field("oneWayDistance", "One-way distance (miles)", 12),
      field("officeDaysPerWeek", "Office days per week", 3, 0, 7, true),
      field("workingWeeksPerYear", "Working weeks per year", 46, 1, 52, true),
    ],
    (oneWayDistance, officeDaysPerWeek, workingWeeksPerYear) => 2 * oneWayDistance * officeDaysPerWeek * workingWeeksPerYear,
    "Double the one-way mileage, then multiply by office days and working weeks.",
    "Use average attendance and exclude weeks without commuting.",
    "3312 miles", "time-duration-calculator"
  ),

  estimate(
    "average-journey-speed-calculator", "Average Journey Speed Calculator", dateTime, "Average speed over the journey", "mph",
    [
      field("distance", "Distance (miles)", 55),
      field("elapsedTime", "Elapsed time (minutes)", 75, 0.000001, 1e9),
    ],
    (distance, elapsedTime) => 60 * distance / elapsedTime,
    "Divide miles by the journey time in hours.",
    "Include stops if you want an overall door-to-door average.",
    "44 mph", "time-duration-calculator"
  ),

  estimate(
    "journey-delay-calculator", "Journey Delay Calculator", dateTime, "Time lost on a journey", "min",
    [
      field("plannedJourneyTime", "Planned journey time (minutes)", 45),
      field("actualJourneyTime", "Actual journey time (minutes)", 56),
    ],
    (plannedJourneyTime, actualJourneyTime) => actualJourneyTime - plannedJourneyTime,
    "Subtract planned from actual duration to get the change in journey time.",
    "A negative result means the journey was completed faster than planned.",
    "11 min", "time-duration-calculator"
  ),

  estimate(
    "ferry-travel-cost-calculator", "Ferry Travel Cost Calculator", financial, "Total ferry trip cost", "£",
    [
      field("outboundFare", "Outbound fare (£)", 55),
      field("returnFare", "Return fare (£)", 60),
      field("vehicleAndPassengerSupplements", "Vehicle and passenger supplements (£)", 25),
      field("otherBookingCharges", "Other booking charges (£)", 10),
    ],
    (outboundFare, returnFare, vehicleAndPassengerSupplements, otherBookingCharges) => outboundFare + returnFare + vehicleAndPassengerSupplements + otherBookingCharges,
    "Add both fares and the separately quoted supplements and booking charges.",
    "Enter inclusive fares and only add charges that the ferry operator lists separately.",
    "£150.00", "monthly-budget-calculator"
  ),

  estimate(
    "car-hire-total-cost-calculator", "Car Hire Total Cost Calculator", financial, "Total car hire cost", "£",
    [
      field("dailyHirePrice", "Daily hire price (£)", 35),
      field("rentalDays", "Rental days", 5, 1, 1000000, true),
      field("oneOffCharges", "One-off charges (£)", 50),
      field("dailyExtras", "Daily extras (£)", 10),
    ],
    (dailyHirePrice, rentalDays, oneOffCharges, dailyExtras) => (dailyHirePrice + dailyExtras) * rentalDays + oneOffCharges,
    "Add daily extras to the daily hire rate, multiply by rental days, then add one-off charges.",
    "Use the supplier’s billed days. Refundable deposits are outside the total.",
    "£275.00", "monthly-budget-calculator"
  ),

  estimate(
    "uk-fluid-ounces-to-millilitres-calculator", "UK Fluid Ounces to Millilitres Calculator", conversions, "Volume in millilitres", "mL",
    [
      field("ukFluidOunces", "UK fluid ounces", 8),
    ],
    (ukFluidOunces) => ukFluidOunces * 4546.09 / 160,
    "Multiply by 4,546.09 divided by 160, the number of UK fluid ounces in one imperial gallon.",
    "The UK and US fluid ounce are different volumes.",
    "227.3045 mL", "unit-converter"
  ),

  estimate(
    "uk-gallons-to-litres-calculator", "UK Gallons to Litres Calculator", conversions, "Volume in litres", "L",
    [
      field("ukGallons", "UK gallons", 5),
    ],
    (ukGallons) => 4.54609 * ukGallons,
    "Multiply imperial gallons by 4.54609 litres per gallon.",
    "Uses the UK imperial gallon. Check the gallon definition on imported equipment.",
    "22.7305 L", "unit-converter"
  ),

  estimate(
    "square-metres-to-square-feet-calculator", "Square Metres to Square Feet Calculator", conversions, "Area in square feet", "ft²",
    [
      field("area", "Area (m²)", 20),
    ],
    (area) => area / 0.3048 ** 2,
    "Divide square metres by 0.3048 squared, the area of one square foot in square metres.",
    "Enter an area in square metres. For lengths, use a linear converter.",
    "215.2782 ft²", "unit-converter"
  ),

  estimate(
    "hectares-to-acres-calculator", "Hectares to Acres Calculator", conversions, "Land area in acres", "acres",
    [
      field("landArea", "Land area (ha)", 2),
    ],
    (landArea) => 10000 * landArea / (43560 * 0.3048 ** 2),
    "Convert hectares to square metres, then divide by the square metres in one international acre.",
    "Uses the international acre of 43,560 square feet.",
    "4.9421 acres", "unit-converter"
  ),

  estimate(
    "bar-to-psi-calculator", "Bar to PSI Calculator", conversions, "Pressure in pounds per square inch", "psi",
    [
      field("pressure", "Pressure (bar)", 2.2),
    ],
    (pressure) => pressure * 100000 / 6894.757293168,
    "Multiply bar by 100,000 to get pascals and divide by the pascals in one psi.",
    "Keeps the pressure reference unchanged. Follow your equipment’s specified pressure limits.",
    "31.9083 psi", "unit-converter"
  ),

  estimate(
    "stone-and-pounds-to-kilograms-calculator", "Stone and Pounds to Kilograms Calculator", conversions, "Weight in kilograms", "kg",
    [
      field("wholeStone", "Whole stone", 11, 1, 1000000, true),
      field("remainingPounds", "Remaining pounds", 7, 0, 13.9999),
    ],
    (wholeStone, remainingPounds) => (14 * wholeStone + remainingPounds) * 0.45359237,
    "Convert stone to pounds at 14 pounds per stone. Add remaining pounds, then multiply by 0.45359237.",
    "Use the pounds field for the remainder below 14 lb.",
    "73.0284 kg", "unit-converter"
  ),

  estimate(
    "litres-per-minute-to-cubic-metres-per-hour-calculator", "Litres per Minute to Cubic Metres per Hour Calculator", conversions, "Flow in cubic metres per hour", "m³/h",
    [
      field("flow", "Flow (L/min)", 25),
    ],
    (flow) => flow * 60 / 1000,
    "Multiply litres per minute by 60, then divide by 1,000.",
    "This is a volumetric conversion at the same flow conditions.",
    "1.5 m³/h", "unit-converter"
  ),

  estimate(
    "kilowatt-hours-to-megajoules-calculator", "Kilowatt-hours to Megajoules Calculator", conversions, "Energy in megajoules", "MJ",
    [
      field("energy", "Energy (kWh)", 15),
    ],
    (energy) => energy * 3.6,
    "Multiply by 3.6 because a kilowatt-hour contains 3.6 million joules.",
    "Enter energy in kWh. Power in kW needs a duration first.",
    "54 MJ", "unit-converter"
  ),
];

export const phaseFourCalculators = phaseFourDefinitions.map(({ config }) => config);
export const phaseFourGuides = Object.fromEntries(phaseFourDefinitions.map(({ config, guide }) => [config.slug, guide]));
