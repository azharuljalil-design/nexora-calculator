import { amount, dailyLife, gbp, phaseThreeEntry, positive, unit, whole } from "./phaseThreeDefinition";
import { numberInput, sources } from "./phaseTwoDefinition";

const surfaces = [sources.geometry, sources.si];
const volumes = [sources.maths, sources.si];
const room = () => [positive("length", "Area length (m)"), positive("width", "Area width (m)")];
const area = () => positive("area", "Area to cover (m²)");
const depth = () => positive("depth", "Finished depth (cm)");
const waste = () => numberInput("waste", "Extra material allowance (%)", 0, 100);
const roundUp = (quantity: number) => Math.ceil(Number(quantity.toPrecision(14)));

export const phaseThreeHome = [
  phaseThreeEntry({
    slug: "wallpaper-roll-calculator", name: "Wallpaper Roll Calculator", category: dailyLife,
    description: "Estimate whole wallpaper rolls from wall dimensions, roll dimensions and the pattern repeat.",
    inputs: [positive("wallWidth", "Total wall width (m)"), positive("height", "Wall height including trimming (m)"), positive("rollLength", "Roll length (m)"), positive("rollWidth", "Roll width (m)"), amount("repeat", "Straight pattern repeat (cm, 0 for plain)")],
    solve: ({ wallWidth, height, rollLength, rollWidth, repeat }) => {
      const period = +repeat / 100;
      const drop = period ? roundUp(+height / period) * period : +height;
      const perRoll = Math.floor(Number((+rollLength / drop).toPrecision(14)));
      return perRoll === 0 ? "Roll too short for one drop" : unit(roundUp(roundUp(+wallWidth / +rollWidth) / perRoll), "rolls");
    },
    label: "Estimated rolls to buy",
    history: "Wallpaper sold in rolls must be cut into whole drops. Repeating printed patterns add waste when each drop must start at a matching point.",
    method: "Divide wall width by roll width and round up to drops. For a straight match, round the cut length up to the next pattern multiple. Count how many whole drops fit a roll and round rolls up.",
    terms: [["Drop", "A full-length wallpaper strip.", "A 2.5 m drop reaches from ceiling to floor before trimming."], ["Pattern repeat", "Distance between matching points in the design.", "A repeat of 50 cm."], ["Roll yield", "Whole usable drops from one roll.", "10 m divided by 2.5 m gives four drops."]],
    sample: { wallWidth: 5, height: 2.5, rollLength: 10, rollWidth: .5, repeat: 0 }, expected: "3 rolls", example: "A 5 m span needs 10 half-metre drops. Four fit on each roll, so buy three rolls.",
    limits: "For equally tall walls and straight repeats only. Allow for trimming, staggered matches, corners, doors, windows, awkward offcuts and batch matching.",
    sources: surfaces, related: ["paint-coverage-calculator", "area-converter"]
  }),
  phaseThreeEntry({
    slug: "tile-box-calculator", name: "Tile Box Calculator", category: dailyLife,
    description: "Estimate how many whole boxes of wall or floor tiles to buy from area, pack coverage and an extra allowance.",
    inputs: [area(), positive("coverage", "Tile coverage per box (m²)"), waste()],
    solve: ({ area, coverage, waste }) => unit(roundUp(+area * (1 + +waste / 100) / +coverage), "boxes"), label: "Tile boxes to buy",
    history: "Tiles are sold by piece or box. Pack coverage converts a room measurement into an order quantity, including pieces lost to cuts and breakage.",
    method: "Add the waste allowance to the area, divide by the coverage printed on each box and round up.",
    terms: [["Surface area", "The area receiving tile.", "12 m²."], ["Coverage", "Square metres of tiles supplied per box.", "1.2 m² per box."], ["Extra allowance", "A percentage reserved for cuts and breakage.", "10% adds 1.2 m² to 12 m²."]],
    sample: { area: 12, coverage: 1.2, waste: 10 }, expected: "11 boxes", example: "12 m² plus 10% is 13.2 m². At 1.2 m² per box, order 11 boxes.",
    limits: "Measure separately for differing tiles and layouts. Verify box coverage, tile orientation, cut patterns and any batching requirements.",
    sources: surfaces, related: ["flooring-calculator", "area-converter"]
  }),
  phaseThreeEntry({
    slug: "gravel-tonnage-calculator", name: "Gravel Tonnage Calculator", category: dailyLife,
    description: "Estimate gravel tonnes for a rectangular driveway, path or bed from depth and supplier bulk density.",
    inputs: [...room(), depth(), positive("density", "Gravel bulk density (tonnes per m³)")],
    solve: ({ length, width, depth, density }) => unit(+length * +width * +depth / 100 * +density, "tonnes"), label: "Estimated tonnes of gravel",
    history: "Aggregates can be quoted by volume or by weight. A supplier's bulk density links a measured bed to the mass ordered.",
    method: "Convert depth to metres, multiply by length and width for volume, then multiply by the entered bulk density.",
    terms: [["Bulk density", "Mass per cubic metre including the gaps between stones.", "1.6 tonnes per m³."], ["Finished depth", "Thickness of the gravel layer.", "5 cm = 0.05 m."], ["Tonne", "A metric mass unit of 1,000 kg.", "0.8 tonnes = 800 kg."]],
    sample: { length: 5, width: 2, depth: 5, density: 1.6 }, expected: "0.8 tonnes", example: "5 m × 2 m × 0.05 m gives 0.5 m³. At 1.6 tonnes per m³, that is 0.8 tonnes.",
    limits: "Use the supplier's density for your specific product and check the ordering allowance for compaction, drainage and uneven ground.",
    sources: volumes, related: ["concrete-volume-calculator", "topsoil-calculator"]
  }),
  phaseThreeEntry({
    slug: "topsoil-calculator", name: "Topsoil Volume Calculator", category: dailyLife,
    description: "Estimate cubic metres of topsoil for a rectangular bed or lawn from area, depth and an extra allowance.",
    inputs: [...room(), depth(), waste()],
    solve: ({ length, width, depth, waste }) => unit(+length * +width * +depth / 100 * (1 + +waste / 100), "m³"), label: "Estimated topsoil volume",
    history: "Topsoil deliveries are commonly quoted in bulk volume. Area and layer depth give a baseline before allowances for settling or uneven ground.",
    method: "Multiply length, width and depth in metres, and then multiply by one plus the extra allowance as a fraction.",
    terms: [["Topsoil depth", "Desired thickness of the topsoil layer.", "10 cm."], ["Cubic metre", "Volume of a 1 m cube.", "0.8 m³ is 800 litres."], ["Extra allowance", "Volume added for practical conditions.", "10% adds 0.08 m³ to 0.8 m³."]],
    sample: { length: 4, width: 2, depth: 10, waste: 10 }, expected: "0.88 m³", example: "4 m × 2 m × 0.1 m gives 0.8 m³. Adding 10% brings the result to 0.88 m³.",
    limits: "Use an average depth for uneven areas and check the supplier's settling, packing and delivery allowances.",
    sources: volumes, related: ["mulch-calculator", "gravel-tonnage-calculator"]
  }),
  phaseThreeEntry({
    slug: "mulch-calculator", name: "Garden Mulch Bag Calculator", category: dailyLife,
    description: "Estimate bags of garden mulch from coverage area, depth and the volume printed on each bag.",
    inputs: [area(), depth(), positive("bag", "Volume per bag (litres)")],
    solve: ({ area, depth, bag }) => unit(roundUp(+area * +depth * 10 / +bag), "bags"), label: "Mulch bags to buy",
    history: "Bagged garden materials use litres even when garden sizes are measured in square metres. Converting the layer volume makes the bag count comparable.",
    method: "Multiply square metres by centimetres of depth and by ten to get litres. Divide by litres per bag and round up.",
    terms: [["Coverage area", "The surface receiving mulch.", "8 m²."], ["Mulch depth", "Thickness of the layer.", "5 cm."], ["Bag volume", "Amount sold in a single bag.", "50 litres."]],
    sample: { area: 8, depth: 5, bag: 50 }, expected: "8 bags", example: "Eight square metres at 5 cm requires 400 litres, which is eight 50-litre bags.",
    limits: "Uses a uniform layer and the labelled bag volume. Adjust area for exclusions and allow separately for settling or spillage.",
    sources: volumes, related: ["topsoil-calculator", "volume-converter"]
  }),
  phaseThreeEntry({
    slug: "fence-panel-calculator", name: "Fence Panel Calculator", category: dailyLife,
    description: "Estimate whole panels for a straight fence run using the spacing of the installed panels.",
    inputs: [positive("length", "Net fence run after openings (m)"), positive("pitch", "Installed panel pitch, including shared post allowance (m)")],
    solve: ({ length, pitch }) => unit(roundUp(+length / +pitch), "panels"), label: "Estimated fence panels",
    history: "Prefabricated fencing is ordered in sections, so a measured run must be rounded to a whole panel count.",
    method: "Divide the net length of the uninterrupted run by the installed distance covered per panel, then round up.",
    terms: [["Fence run", "The length to cover, excluding gates in this model.", "10 m of uninterrupted fencing."], ["Panel pitch", "Installed distance covered by one repeated panel section.", "1.8 m between matching post positions."], ["End section", "Part of the last panel that may need trimming.", "The remainder beyond five panels."]],
    sample: { length: 10, pitch: 1.8 }, expected: "6 panels", example: "10 ÷ 1.8 is about 5.56, so budget for six panels.",
    limits: "Measure each run separately. Does not count posts, gates, fixings or material for slopes and corners.",
    sources: surfaces, related: ["paint-coverage-calculator", "area-converter"]
  }),
  phaseThreeEntry({
    slug: "decking-board-calculator", name: "Decking Board Calculator", category: dailyLife,
    description: "Estimate how many decking boards to buy from deck area, board face size and extra allowance.",
    inputs: [area(), positive("length", "Board length (m)"), positive("width", "Exposed board width (cm)"), waste()],
    solve: ({ area, length, width, waste }) => unit(roundUp(+area * (1 + +waste / 100) / (+length * +width / 100)), "boards"), label: "Estimated decking boards",
    history: "Decking boards are sold in stock lengths. Converting each board's face to square metres gives a first estimate before a cut plan.",
    method: "Multiply board length by width in metres. Divide deck area plus the entered allowance by board area and round up.",
    terms: [["Board face", "The top area covered by one board.", "3 m × 0.15 m = 0.45 m²."], ["Deck area", "The surface to cover.", "9 m²."], ["Cut allowance", "Extra material for ends and layout.", "10% of 9 m² adds 0.9 m²."]],
    sample: { area: 9, length: 3, width: 15, waste: 10 }, expected: "22 boards", example: "9.9 m² with allowance divided by 0.45 m² per board gives 22 boards.",
    limits: "Coverage-only estimate, assuming no gaps. Confirm the board layout, required expansion gaps, joists, cut lengths and supporting structure separately.",
    sources: surfaces, related: ["flooring-calculator", "rectangle-area-calculator"]
  }),
  phaseThreeEntry({
    slug: "rainwater-harvesting-calculator", name: "Rainwater Harvesting Volume Calculator", category: dailyLife,
    description: "Estimate litres of rainwater available from a roof using rainfall, horizontal catchment area and a collection factor.",
    inputs: [area(), amount("rain", "Rainfall for the period (mm)"), numberInput("factor", "Collection factor (%)", 0, 100)],
    solve: ({ area, rain, factor }) => unit(+area * +rain * +factor / 100, "litres"), label: "Estimated water captured",
    history: "Roof harvesting collects rainfall for storage. Millimetres of rain on a horizontal catchment translate directly into litres per square metre.",
    method: "Multiply plan area by rainfall in millimetres and by the collection factor as a decimal.",
    terms: [["Plan area", "Roof area projected onto a horizontal surface.", "50 m²."], ["Rainfall depth", "Water depth measured over the period.", "10 mm."], ["Collection factor", "The fraction that makes it into storage.", "80% after estimated losses."]],
    sample: { area: 50, rain: 10, factor: 80 }, expected: "400 litres", example: "50 m² × 10 mm × 80% gives about 400 litres.",
    limits: "Does not model tank overspill or individual storms. Use horizontal area and a measured or appropriately assumed runoff factor. This is not a potable-water assessment.",
    sources: volumes, related: ["volume-converter", "water-bill-calculator"]
  }),
  phaseThreeEntry({
    slug: "shower-running-cost-calculator", name: "Shower Water Cost Calculator", category: dailyLife,
    description: "Estimate the metered water and sewerage charge for showers from flow, time, frequency and a combined water tariff.",
    inputs: [amount("flow", "Shower flow (litres per minute)"), amount("minutes", "Minutes per shower"), whole("count", "Number of showers"), amount("rate", "Effective water and sewerage rate (£ per m³)")],
    solve: ({ flow, minutes, count, rate }) => gbp(+flow * +minutes * +count / 1000 * +rate), label: "Estimated shower water charges",
    history: "When homes are metered, individual uses can be budgeted by volume. Shower flow multiplied by time gives a volume for estimating the variable charge.",
    method: "Multiply flow by minutes and shower count. Divide litres by 1,000 to get cubic metres, then multiply by the effective unit charge.",
    terms: [["Flow rate", "Litres of water used each minute.", "8 litres/minute."], ["Cubic metre", "One thousand litres.", "Ten 50-litre showers use 0.5 m³."], ["Effective unit charge", "Combined marginal water and wastewater rate.", "£4 per m³."]],
    sample: { flow: 8, minutes: 10, count: 10, rate: 4 }, expected: "£3.20", example: "Ten 80-litre showers use 800 litres, or 0.8 m³. At £4 per m³ the variable water cost is £3.20.",
    limits: "Excludes water heating, standing charges and unmetered tariffs. Use an effective wastewater charge that matches your supplier's billing basis.",
    sources: [sources.si, ["Ofwat: water bills", "https://www.ofwat.gov.uk/households/your-water-bill/"]], related: ["water-bill-calculator", "electricity-cost-calculator"]
  }),
  phaseThreeEntry({
    slug: "electric-heater-cost-calculator", name: "Electric Heater Running Cost Calculator", category: dailyLife,
    description: "Estimate seasonal electric heater running costs using rated power, thermostat duty cycle, daily use and tariff.",
    inputs: [amount("power", "Rated power (kW)"), numberInput("hours", "Scheduled heating hours per day", 0, 24), numberInput("duty", "Share of time actively heating (%)", 0, 100), whole("days", "Heating days", 0, 366), amount("rate", "Unit rate (pence per kWh)")],
    solve: ({ power, hours, duty, days, rate }) => gbp(+power * +hours * +duty / 100 * +days * +rate / 100), label: "Estimated heating energy cost",
    history: "Thermostatically controlled heaters cycle on and off. The active share of the scheduled heating period helps translate a power rating into estimated energy use.",
    method: "Multiply rated kW by scheduled hours and the active share, then by days. Multiply the resulting kWh by the tariff in pounds.",
    terms: [["Rated power", "Electrical power drawn when heating at the entered setting.", "2 kW."], ["Duty cycle", "Share of the scheduled time actively heating.", "50% of four scheduled hours gives two powered hours."], ["Energy tariff", "The price per unit of metered energy.", "30p per kWh."]],
    sample: { power: 2, hours: 4, duty: 50, days: 20, rate: 30 }, expected: "£24.00", example: "Two active hours a day at 2 kW for 20 days use 80 kWh. At 30p that costs £24.",
    limits: "Use your own tariff and a realistic on-time assumption. Excludes standing charges, alternative rates, variable power and heat pump efficiency.",
    sources: [sources.si, sources.maths], related: ["electricity-cost-calculator", "gas-meter-to-kwh-calculator"]
  })
];
