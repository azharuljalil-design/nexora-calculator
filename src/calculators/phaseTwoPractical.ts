import { formatCurrency } from "../lib/format";
import { definition, formatResult, numberInput, positive, sources } from "./phaseTwoDefinition";
import type { CalculatorInputConfig } from "@/types/calculatorTypes";
import type { PhaseOneGuideData } from "./phaseOneGuides";

type Guide = PhaseOneGuideData;
const category = "Daily Life Calculators";
const maths = [sources.maths, sources.geometry];
const measures = [sources.si, sources.imperial];
const allowance: Guide["terms"][number] = ["Allowance", "The percentage added to the basic estimate.", "10% on 10 m² adds 1 m²"];
const gbp = (amount: number) => formatCurrency(amount, "GBP");
const waste = numberInput("extra", "Extra allowance (%)", 0, 100);

function practical(
  slug: string, name: string, description: string, label: string, inputs: CalculatorInputConfig[],
  solve: Parameters<typeof definition>[5], history: string, method: string, terms: Guide["terms"],
  values: Record<string, string>, expected: string, example: string, limits: string,
  references: Guide["sources"], relatedSlugs: string[]
) {
  return definition(slug, name, category, description, inputs, solve, label, history, method, terms,
    { values, expected, text: example }, limits, references, relatedSlugs);
}

export const phaseTwoPractical = [
  practical("paint-coverage-calculator", "Paint Coverage Calculator", "Estimate paint in litres from the area, number of coats and product coverage.", "Estimated paint",
    [positive("area", "Paintable area (m²)"), numberInput("coats", "Number of coats", 1, 20, 1), positive("coverage", "Coverage per coat (m² per litre)")],
    ({ area, coats, coverage }) => formatResult(Number(area) * Number(coats) / Number(coverage)) + " L",
    "The measure of how much surface a coating covers is older than modern packaging. SI-based litres and square metres made coverage rates easier to express consistently on metric product labels.",
    "Multiply the paintable area by the number of coats, then divide by the product’s square metres per litre per coat.",
    [["Paintable area", "The area to coat after subtracting any excluded openings.", "40 m²"], ["Coat", "One complete application of paint.", "Two coats cover the same area twice"], ["Coverage", "Area covered by one litre for one coat.", "10 m²/L"]],
    { area: "40", coats: "2", coverage: "10" }, "8 L", "40 m² × 2 coats ÷ 10 m² per litre gives 8 L.",
    "Check the product label. Surface porosity, application method, waste and available tin sizes change what you should buy.", measures, ["rectangle-area-calculator", "area-converter"]),
  practical("flooring-calculator", "Flooring Calculator", "Estimate how many packs of flooring a rectangular room needs.", "Packs to buy",
    [positive("length", "Room length (m)"), positive("width", "Room width (m)"), positive("pack", "Coverage per pack (m²)"), waste],
    ({ length, width, pack, extra }) => {
      const packs = Number(length) * Number(width) * (1 + Number(extra) / 100) / Number(pack);
      return formatResult(Math.ceil(Number(packs.toPrecision(14))));
    },
    "Calculating square areas has a long history in surveying and construction. Pack coverage in square metres applies the same area arithmetic to modern modular flooring.",
    "Multiply room length by width, apply the extra percentage, divide by pack coverage and round up to a whole pack.",
    [["Room area", "The area of the rectangular floor.", "5 m × 4 m = 20 m²"], ["Pack coverage", "Area covered by one complete pack.", "2 m²"], allowance],
    { length: "5", width: "4", pack: "2", extra: "10" }, "11", "20 m² plus 10% gives 22 m². At 2 m² per pack, buy 11 packs.",
    "Break irregular rooms into rectangles and account for the layout and manufacturer’s advice before ordering.", maths, ["rectangle-area-calculator", "paint-coverage-calculator"]),
  practical("concrete-volume-calculator", "Concrete Volume Calculator", "Estimate the volume of concrete for a rectangular slab.", "Estimated concrete",
    [positive("length", "Slab length (m)"), positive("width", "Slab width (m)"), positive("depth", "Slab depth (cm)"), waste],
    ({ length, width, depth, extra }) => formatResult(Number(length) * Number(width) * (Number(depth) / 100) * (1 + Number(extra) / 100)) + " m³",
    "Construction measurement has long used geometric volume. Modern metric estimates typically express the size of a rectangular pour in cubic metres, with thickness often measured in centimetres.",
    "Convert depth from centimetres to metres. Multiply length by width and depth, then apply the extra percentage.",
    [["Slab", "A flat rectangular concrete layer in this model.", "A 5 m by 4 m pad"], ["Depth", "Thickness of the pour.", "10 cm = 0.1 m"], allowance],
    { length: "5", width: "4", depth: "10", extra: "10" }, "2.2 m³", "5 × 4 × 0.1 gives 2 m³. Adding 10% gives 2.2 m³.",
    "Use this for a quantity estimate. Slab thickness, reinforcement and load requirements need a suitable design.", maths, ["cuboid-volume-calculator", "volume-converter"]),
  practical("fuel-cost-calculator", "Fuel Cost Calculator", "Estimate the cost of a trip using miles, UK miles per gallon, and a price per litre.", "Estimated fuel cost",
    [numberInput("miles", "Trip distance (miles)"), positive("mpg", "Fuel economy (UK mpg)"), numberInput("price", "Fuel price (£ per litre)")],
    ({ miles, mpg, price }) => gbp(Number(miles) / Number(mpg) * 4.54609 * Number(price)),
    "UK motoring kept miles and miles per imperial gallon while fuel retailing came to quote prices per litre. UK regulations specify the imperial gallon’s metric equivalent.",
    "Divide the trip distance in miles by UK mpg. Multiply by 4.54609 litres per imperial gallon, then by the price per litre.",
    [["UK mpg", "Miles travelled per imperial gallon.", "50 mpg"], ["Imperial gallon", "A UK volume equal to 4.54609 L.", "2 imperial gallons = 9.09218 L"], ["Fuel price", "The price paid for each litre.", "£1.50/L"]],
    { miles: "100", mpg: "50", price: "1.50" }, "£13.64", "100 miles at 50 mpg uses 2 imperial gallons, or 9.09218 L. At £1.50/L this costs about £13.64.",
    "Use UK mpg. The estimate assumes the entered fuel economy stays constant throughout the trip.", [sources.imperial], ["fuel-economy-converter", "travel-time-calculator"]),
  practical("electricity-cost-calculator", "Electricity Cost Calculator", "Estimate appliance energy cost from rated watts, use time, and your electricity unit rate.", "Estimated electricity cost",
    [numberInput("watts", "Appliance power (W)"), numberInput("hours", "Running time (hours)"), numberInput("rate", "Unit rate (pence per kWh)")],
    ({ watts, hours, rate }) => gbp(Number(watts) / 1000 * Number(hours) * Number(rate) / 100),
    "Electricity measurement distinguishes power, measured in watts, from energy. Billing uses the kilowatt-hour to express total energy over a period of operation.",
    "Divide watts by 1,000, multiply by running hours to get kWh, then multiply by the unit rate in pounds.",
    [["Power", "The rate of energy consumption.", "1,000 W = 1 kW"], ["Kilowatt-hour", "The energy used by 1 kW running for one hour.", "1 kW × 2 h = 2 kWh"], ["Unit rate", "The cost per kWh.", "30p/kWh = £0.30/kWh"]],
    { watts: "1000", hours: "2", rate: "30" }, "£0.60", "1,000 W for 2 hours uses 2 kWh. At 30p per kWh this costs 60p.",
    "Use your own tariff. Rated power may differ from actual use. Standing charges and time-of-use changes are excluded.", [sources.si, sources.conversions], ["energy-converter", "power-converter"]),
  practical("travel-time-calculator", "Travel Time Calculator", "Estimate journey duration from distance and average speed.", "Estimated travel time",
    [numberInput("distance", "Distance (miles)"), positive("speed", "Average speed (mph)")],
    ({ distance, speed }) => formatResult(Number(distance) / Number(speed) * 60) + " min",
    "Rail and road timetables made duration estimates a practical use of distance and average speed. UK roads continue to give route distances and speeds in miles and miles per hour.",
    "Divide distance in miles by speed in miles per hour to get hours, then multiply by 60 to obtain minutes.",
    [["Distance", "The length of the route.", "120 miles"], ["Average speed", "Distance covered per hour on average.", "60 mph"], ["Duration", "The total elapsed travel time under the entered assumption.", "120 minutes"]],
    { distance: "120", speed: "60" }, "120 min", "120 miles ÷ 60 mph = 2 hours, or 120 minutes.",
    "This is a constant-average-speed estimate. Enter an average that reflects stops if you want to include them.", measures, ["speed-converter", "time-duration-calculator", "fuel-cost-calculator"]),
  practical("recipe-scaling-calculator", "Recipe Scaling Calculator", "Scale an ingredient quantity to a different number of servings.", "Scaled ingredient amount",
    [numberInput("amount", "Original ingredient amount"), positive("original", "Original servings"), positive("target", "Target servings")],
    ({ amount, original, target }) => Number(amount) * Number(target) / Number(original),
    "Cookbooks increasingly used standardised measurements and stated yields as publication moved from household notes to widely distributed recipes. Scaling a yield applies the older arithmetic of direct proportion.",
    "Divide target servings by original servings, then multiply the ingredient amount by that ratio. Keep the original unit.",
    [["Yield", "The number of servings a recipe makes.", "4 servings"], ["Scaling factor", "The ratio of target to original servings.", "6 ÷ 4 = 1.5"], ["Ingredient amount", "A quantity stated in the recipe’s own unit.", "200 g of flour"]],
    { amount: "200", original: "4", target: "6" }, "300", "A 4-serving recipe uses 200 g. For 6 servings multiply by 6 ÷ 4 to get 300 g.",
    "The method assumes proportional scaling. Cooking time, pan size, seasoning and raising agents can require adjustments.",
    [sources.maths, sources.si], ["proportion-calculator", "cooking-volume-converter"]),
  practical("screen-aspect-ratio-calculator", "Screen Aspect Ratio Calculator", "Calculate the simplest width-to-height ratio for an image or display.", "Width-to-height ratio",
    [numberInput("width", "Width (pixels)", 1, 1e9, 1), numberInput("height", "Height (pixels)", 1, 1e9, 1)],
    ({ width, height }) => {
      const w = Number(width), h = Number(height);
      let a = w, b = h;
      while (b) [a, b] = [b, a % b];
      return w / a + ":" + h / a;
    },
    "Early television commonly used 4:3. The CCIR approved HDTV Recommendation 709 in 1990 with a 16:9 picture aspect ratio.",
    "Take the width and height in pixels and divide both by their greatest common divisor.",
    [["Aspect ratio", "The relationship between the width and height of a picture.", "16:9"], ["Pixel dimensions", "The pixel counts across and down the image.", "1,920 × 1,080"], ["Greatest common divisor", "The largest whole number that divides both values.", "120 for 1,920 and 1,080"]],
    { width: "1920", height: "1080" }, "16:9", "1,920 and 1,080 share 120 as their greatest common divisor, so the ratio simplifies to 16:9.",
    "Enter whole pixel counts. The display ratio assumes square pixels and the full active image area.",
    [["International Telecommunication Union: HDTV history", "https://www.itu.int/net/ITU-R/information/docs/flyers/hdtv-25th-anniversary-en.pdf"]], ["ratio-calculator", "greatest-common-divisor-calculator"])
];
