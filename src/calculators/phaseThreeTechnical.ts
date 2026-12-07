import { amount, choice, conversions, dailyLife, financial, percent, phaseThreeEntry, positive, unit, whole } from "./phaseThreeDefinition";
import { numberInput, sources } from "./phaseTwoDefinition";

const mathsAndUnits = [sources.maths, sources.si];

export const phaseThreeTechnical = [
  phaseThreeEntry({
    slug: "cycling-cadence-speed-calculator", name: "Cycling Cadence to Speed Calculator", category: dailyLife,
    description: "Estimate bicycle speed in mph from cadence, wheel rollout and the selected front and rear gear teeth.",
    inputs: [amount("rpm", "Pedalling cadence (rpm)"), positive("wheel", "Loaded wheel rollout (m per turn)"), whole("front", "Front chainring teeth", 1, 200), whole("rear", "Rear sprocket teeth", 1, 200)],
    solve: ({ rpm, wheel, front, rear }) => unit(+rpm * +front / +rear * +wheel * 60 / 1609.344, "mph"), label: "Estimated cycling speed",
    history: "Chain-driven bicycle gears trade pedalling speed against wheel rotation. A wheel rollout measurement links the selected gear to distance.",
    method: "Multiply cadence by front teeth divided by rear teeth and by metres per wheel revolution. Multiply by 60 and divide by 1,609.344 to convert metres per minute to mph.",
    terms: [["Cadence", "Pedal revolutions per minute.", "90 rpm."], ["Gear ratio", "Front chainring teeth divided by rear sprocket teeth.", "48 ÷ 16 = 3."], ["Wheel rollout", "Distance travelled per wheel revolution under load.", "2.1 m."]],
    sample: { rpm: 90, wheel: 2.1, front: 48, rear: 16 }, expected: "21.139 mph", example: "At 90 rpm in a 48:16 gear with 2.1 m rollout, the model gives about 21.14 mph.",
    limits: "Assumes a simple single chain-drive ratio and no error in the loaded rollout. Internal gearing, tyre deformation and measurements may change the result.",
    sources: mathsAndUnits, related: ["speed-converter", "travel-time-calculator"]
  }),
  phaseThreeEntry({
    slug: "running-pace-calculator", name: "Running Pace Calculator", category: dailyLife,
    description: "Calculate average running pace in minutes and seconds per kilometre or mile from distance and elapsed time.",
    inputs: [positive("distance", "Distance run"), choice("distanceUnit", "Distance and pace unit", { km: "Kilometres", mile: "Miles" }), whole("minutes", "Whole elapsed minutes", 0, 10000), whole("seconds", "Additional elapsed seconds", 0, 59)],
    solve: ({ distance, distanceUnit, minutes, seconds }) => {
      const pace = Math.round((+minutes * 60 + +seconds) / +distance);
      return Math.floor(pace / 60) + ":" + String(pace % 60).padStart(2, "0") + (distanceUnit === "km" ? " min/km" : " min/mile");
    }, label: "Average running pace",
    history: "Distance running often reports time per unit of distance. Pace is the reciprocal way of expressing speed and is easy to compare with target splits.",
    method: "Convert elapsed minutes and seconds to total seconds, divide by distance, round to a second and express the result as minutes and seconds per unit.",
    terms: [["Elapsed time", "The measured total time for the run.", "25 minutes."], ["Pace", "Time needed to travel one unit at the average rate.", "5:00 min/km."], ["Split", "Elapsed time over part of a route.", "The time for kilometre one."]],
    sample: { distance: 5, distanceUnit: "km", minutes: 25, seconds: 0 }, expected: "5:00 min/km", example: "25 minutes over 5 km equals 5 minutes per kilometre.",
    limits: "An average for the entered time and distance. Use moving time separately if that is what you want to compare.",
    sources: mathsAndUnits, related: ["time-duration-calculator", "miles-kilometers-converter"]
  }),
  phaseThreeEntry({
    slug: "bread-hydration-calculator", name: "Bread Dough Hydration Calculator", category: dailyLife,
    description: "Calculate baker's hydration percentage from total flour and water weight in grams.",
    inputs: [positive("flour", "Total flour (g)"), amount("water", "Total water (g)")],
    solve: ({ flour, water }) => percent(+water / +flour * 100), label: "Baker's hydration percentage",
    history: "Baker's percentages use flour as the common base, allowing different-sized batches to keep the same ingredient ratios.",
    method: "Divide total water weight by total flour weight and multiply by 100.",
    terms: [["Flour basis", "Total flour set to 100% in baker's percentages.", "500 g of flour is the base."], ["Hydration", "Water weight as a share of flour weight.", "350 ÷ 500 = 70%."], ["Preferment", "A fermented mixture added to the dough.", "Include its flour and water in the totals."]],
    sample: { flour: 500, water: 350 }, expected: "70%", example: "350 g water divided by 500 g flour gives 70% hydration.",
    limits: "For a flour-and-water ratio by weight. Account for starter or preferment ingredients separately before entering totals, and use a consistent convention for other liquids.",
    sources: mathsAndUnits, related: ["recipe-scaling-calculator", "ratio-calculator"]
  }),
  phaseThreeEntry({
    slug: "coffee-brew-ratio-calculator", name: "Coffee Brew Ratio Calculator", category: dailyLife,
    description: "Find the brew water weight for a measured coffee dose and a chosen water-to-coffee ratio.",
    inputs: [positive("dose", "Ground coffee dose (g)"), positive("ratio", "Parts water to one part coffee")],
    solve: ({ dose, ratio }) => unit(+dose * +ratio, "g water"), label: "Water to add",
    history: "Brew recipes expressed by weight make it easier to preserve a water-to-coffee ratio when changing batch size.",
    method: "Multiply the mass of the coffee dose by the chosen parts of water per one part of coffee.",
    terms: [["Dose", "The mass of dry coffee used.", "18 g."], ["Brew ratio", "The chosen mass relationship.", "1:16 means 16 g water per gram of coffee."], ["Input water", "The water added before brewing.", "18 × 16 = 288 g."]],
    sample: { dose: 18, ratio: 16 }, expected: "288 g water", example: "For 18 g of coffee at a 1:16 input ratio, add 288 g of water.",
    limits: "Calculates input water weight. Beverage yield depends on retained water and preparation. Espresso recipes often state output rather than input ratios.",
    sources: mathsAndUnits, related: ["recipe-scaling-calculator", "ratio-calculator"]
  }),
  phaseThreeEntry({
    slug: "round-cake-tin-converter", name: "Round Cake Tin Recipe Converter", category: dailyLife,
    description: "Work out a recipe scaling multiplier when switching between two round cake tin diameters.",
    inputs: [positive("original", "Original tin internal diameter (cm)"), positive("target", "New tin internal diameter (cm)")],
    solve: ({ original, target }) => unit((+target / +original) ** 2, "× original recipe"), label: "Ingredient scaling multiplier",
    history: "Using a different round tin changes the area available for batter. An area ratio approximates the ingredient adjustment at the same batter depth.",
    method: "Divide the new inner diameter by the original inner diameter and square the result.",
    terms: [["Internal diameter", "Width across the inside of the tin.", "20 cm."], ["Cross-section area", "The circular area used for the comparison.", "A 20 cm tin has about 314 cm²."], ["Scaling multiplier", "How much of the original ingredient quantities to use.", "1.44 means 44% more."]],
    sample: { original: 20, target: 24 }, expected: "1.44 × original recipe", example: "Switching from 20 cm to 24 cm gives (24 ÷ 20)² = 1.44 times the ingredients.",
    limits: "For straight-sided round tins with equivalent batter depth. Check tin capacity, oven behaviour and baking time separately.",
    sources: [sources.geometry, sources.si], related: ["circle-area-calculator", "recipe-scaling-calculator"]
  }),
  phaseThreeEntry({
    slug: "aquarium-water-volume-calculator", name: "Aquarium Water Volume Calculator", category: dailyLife,
    description: "Calculate the geometric water volume in litres for a rectangular aquarium and entered displacement.",
    inputs: [positive("length", "Internal tank length (cm)"), positive("width", "Internal tank width (cm)"), positive("depth", "Actual water depth (cm)"), {
      ...amount("displacement", "Displacement by submerged contents (litres)"),
      validate: (value, values) => Number(value) > Number(values.length) * Number(values.width) * Number(values.depth) / 1000
        ? "Displacement cannot exceed the tank volume at the entered water depth."
        : undefined
    }],
    solve: ({ length, width, depth, displacement }) => unit(Math.max(0, +length * +width * +depth / 1000 - +displacement), "litres"), label: "Estimated water volume",
    history: "Aquarium capacity is often quoted for the full tank. Water depth and displaced volume help estimate the actual amount of water in use.",
    method: "Multiply internal length, width and water depth in centimetres, divide by 1,000 for litres and subtract the submerged displacement.",
    terms: [["Water depth", "Vertical distance from the base to the waterline.", "35 cm rather than the full tank height."], ["Displacement", "Water volume taken up by submerged objects.", "5 litres of rock displacement."], ["Net water volume", "Geometric volume after displacement.", "63 − 5 = 58 litres."]],
    sample: { length: 60, width: 30, depth: 35, displacement: 5 }, expected: "58 litres", example: "60 × 30 × 35 cm is 63 litres. Subtracting 5 litres gives 58 litres of water.",
    limits: "For a rectangular tank. Use internal dimensions and displacement estimates. Do not infer livestock capacity, dosage or load-bearing safety from this figure alone.",
    sources: [sources.geometry, sources.si], related: ["volume-converter", "cuboid-volume-calculator"]
  }),
  phaseThreeEntry({
    slug: "solar-panel-output-calculator", name: "Solar Panel Annual Output Calculator", category: dailyLife,
    description: "Estimate annual solar electricity output from array capacity and a location-specific annual yield assumption.",
    inputs: [amount("capacity", "Rated array capacity (kWp)"), amount("yield", "Estimated annual yield (kWh per kWp)")],
    solve: ({ capacity, yield: annualYield }) => unit(+capacity * +annualYield, "kWh per year"), label: "Estimated annual generation",
    history: "Photovoltaic arrays are rated under standard test conditions. Annual specific yield links that peak rating to an estimate of electricity generation at a real site.",
    method: "Multiply installed peak capacity in kWp by the assumed annual specific yield in kWh per kWp.",
    terms: [["kWp", "Rated peak generating power under standard conditions.", "A 4 kWp array."], ["Specific yield", "Annual electricity per unit of peak capacity.", "850 kWh per kWp."], ["Generation", "Electricity produced over the chosen period.", "4 × 850 = 3,400 kWh per year."]],
    sample: { capacity: 4, yield: 850 }, expected: "3400 kWh per year", example: "For 4 kWp and a site yield assumption of 850 kWh/kWp, annual generation is 3,400 kWh.",
    limits: "Use a site-specific yield estimate that already reflects orientation, shading and system losses. The example yield is illustrative. This does not model seasonal generation, savings or export revenue.",
    sources: [["Energy Saving Trust: solar panels", "https://energysavingtrust.org.uk/advice/solar-panels/"], sources.si], related: ["electricity-cost-calculator", "energy-converter"]
  }),
  phaseThreeEntry({
    slug: "ev-cost-per-mile-calculator", name: "UK EV Cost per Mile Calculator", category: financial,
    description: "Estimate electric car energy cost per mile using battery efficiency, charging efficiency and your tariff in pence per kWh.",
    inputs: [positive("efficiency", "Driving efficiency (miles per battery kWh)"), numberInput("charging", "Charging efficiency (%)", 1, 100), amount("rate", "Tariff (pence per billed kWh)")],
    solve: ({ efficiency, charging, rate }) => unit(+rate / (+efficiency * +charging / 100), "p per mile"), label: "Estimated energy cost per mile",
    history: "EV economy can be expressed as miles per kWh. Converting charger prices to cost per mile gives an energy-only figure comparable across tariffs.",
    method: "Multiply miles per battery kWh by charging efficiency as a fraction to obtain miles per billed kWh. Divide the unit price by that figure.",
    terms: [["Miles per kWh", "Distance travelled on one kWh of energy used from the battery.", "4 miles/kWh."], ["Charging efficiency", "The share of billed energy that reaches the battery.", "90% makes 4 miles per battery kWh equivalent to 3.6 miles per billed kWh."], ["Cost per mile", "Energy charge divided by distance.", "36p ÷ 3.6 miles = 10p/mile."]],
    sample: { efficiency: 4, charging: 90, rate: 36 }, expected: "10 p per mile", example: "At 4 miles per battery kWh, 90% efficiency and a 36p tariff, energy costs about 10p a mile.",
    limits: "Use 100% for charging efficiency if the mileage figure is measured against billed energy. Excludes charger fixed fees, insurance, maintenance, depreciation and route effects.",
    sources: [["Energy Saving Trust: charging electric vehicles", "https://energysavingtrust.org.uk/advice/charging-electric-vehicles"], sources.si],
    related: ["ev-charging-cost-calculator", "fuel-cost-calculator"]
  }),
  phaseThreeEntry({
    slug: "battery-runtime-calculator", name: "Battery Runtime Calculator", category: conversions,
    description: "Estimate runtime in hours from battery energy in watt-hours, usable charge and a constant electrical load.",
    inputs: [amount("capacity", "Rated battery energy (Wh)"), numberInput("usable", "Usable share of rated energy (%)", 0, 100), positive("load", "Average power drawn from battery (W)")],
    solve: ({ capacity, usable, load }) => unit(+capacity * +usable / 100 / +load, "hours"), label: "Estimated runtime",
    history: "Watt-hours combine power and duration. Using battery energy instead of charge in amp-hours allows a direct comparison with load in watts.",
    method: "Multiply rated watt-hours by the usable fraction, then divide by average watts drawn from the battery.",
    terms: [["Watt-hour", "Energy used by one watt for one hour.", "500 Wh."], ["Usable share", "Fraction available for the intended load.", "80% of 500 Wh is 400 Wh."], ["Battery-side load", "Average power including any conversion overhead you account for.", "50 W drawn from the battery."]],
    sample: { capacity: 500, usable: 80, load: 50 }, expected: "8 hours", example: "500 Wh × 80% ÷ 50 W gives eight hours of estimated runtime.",
    limits: "A constant-load estimate only. Battery condition, temperature, converter losses and cut-off settings can materially change runtime. Follow equipment ratings for safety.",
    sources: mathsAndUnits, related: ["energy-converter", "power-converter"]
  }),
  phaseThreeEntry({
    slug: "download-time-calculator", name: "Internet Download Time Calculator", category: conversions,
    description: "Estimate download time using a file size in decimal gigabytes and measured download speed in megabits per second.",
    inputs: [amount("size", "File size (decimal GB)"), positive("speed", "Sustained download speed (Mbps)")],
    solve: ({ size, speed }) => unit(+size * 8000 / +speed / 60, "minutes"), label: "Estimated download time",
    history: "File storage is usually expressed in bytes, while internet connection speeds are expressed in bits per second. Download estimates must account for that distinction.",
    method: "Multiply decimal gigabytes by 8,000 to get megabits. Divide by megabits per second, then divide seconds by 60.",
    terms: [["Decimal GB", "One billion bytes.", "2 GB is 16,000 megabits."], ["Mbps", "One million bits per second.", "Not megabytes per second."], ["Sustained throughput", "The effective speed maintained during transfer.", "100 Mbps in the worked example."]],
    sample: { size: 2, speed: 100 }, expected: "2.6667 minutes", example: "2 GB gives 16,000 megabits. At 100 Mbps this takes 160 seconds, or about 2.67 minutes.",
    limits: "Uses decimal units and assumes the entered speed is sustained for the whole download. Overheads, server limits, Wi-Fi and slower periods are not modelled separately.",
    sources: [sources.binary, sources.si], related: ["data-storage-converter", "time-unit-converter"]
  })
];
