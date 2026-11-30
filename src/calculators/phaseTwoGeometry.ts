import { definition, numberInput, positive, sources } from "./phaseTwoDefinition";
import type { PhaseOneGuideData } from "./phaseOneGuides";

type Term = PhaseOneGuideData["terms"][number];
const area: Term = ["Area", "The size of a flat surface in square units.", "A 1 m by 1 m square has area 1 m²"];
const volume: Term = ["Volume", "The space a three-dimensional solid occupies, in cubic units.", "A 1 m cube has volume 1 m³"];
const length: Term = ["Length unit", "The common unit for all inputs.", "Enter all lengths in metres to obtain results based on metres"];
const radius: Term = ["Radius", "The distance from the centre to the edge of a circle.", "A circle of diameter 6 has radius 3"];
const height: Term = ["Perpendicular height", "The distance measured at right angles to the base.", "A vertical height of 3 m above a horizontal base"];
const history = "Euclid’s Elements, compiled around 300 BCE, organised many earlier geometric results into definitions and proofs. The formulas below are stated in modern notation.";
const solidHistory = "Ancient Greek geometry studied how areas and volumes relate. In the third century BCE, Archimedes wrote On the Sphere and Cylinder, comparing round solids.";

function shape(
  slug: string, name: string, label: string,
  dimensions: string[], values: string[], expected: string,
  method: string, example: string, terms: Term[], solve: (...args: number[]) => number,
  background = history, related = ["unit-converter", "area-converter"]
) {
  const inputs = dimensions.map((label, i) => positive("d" + i, label));
  return definition(slug, name, "Math Calculators", method, inputs,
    data => solve(...inputs.map(input => Number(data[input.name]))), label,
    background, method, [...terms, length],
    { values: Object.fromEntries(inputs.map((input, i) => [input.name, values[i]])), expected, text: example },
    "Use the same unit for every length. This is an ideal shape with positive dimensions. Results are rounded for display.",
    [sources.geometry, sources.maths], related);
}

export const phaseTwoGeometry = [
  shape("circle-area-calculator", "Circle Area Calculator", "Area (square units)", ["Radius"], ["2"], "12.5663706144",
    "Multiply π by the square of the radius.", "For radius 2 m, the area is π × 2² ≈ 12.5664 m².", [radius, area], r => Math.PI * r ** 2,
    "Archimedes used inscribed and circumscribed polygons to bound π in antiquity. The same constant relates a circle’s area to the square of its radius."),
  shape("rectangle-area-calculator", "Rectangle Area Calculator", "Area (square units)", ["Length", "Width"], ["5", "3"], "15",
    "Multiply the length by the width.", "A 5 m by 3 m rectangle has area 15 m².", [["Width", "The side perpendicular to the chosen length.", "3 m"], area], (l, w) => l * w),
  shape("triangle-area-calculator", "Triangle Area Calculator", "Area (square units)", ["Base", "Perpendicular height"], ["6", "4"], "12",
    "Multiply the base by the perpendicular height and divide by two.", "A triangle with base 6 m and height 4 m has area 6 × 4 ÷ 2 = 12 m².", [height, area], (b, h) => b * h / 2),
  shape("pythagorean-theorem-calculator", "Pythagorean Theorem Calculator", "Hypotenuse (length units)", ["First perpendicular side", "Second perpendicular side"], ["3", "4"], "5",
    "Square the perpendicular sides, add the squares and take the square root.", "Perpendicular sides 3 m and 4 m give √(9 + 16) = 5 m.",
    [["Hypotenuse", "The side opposite the right angle.", "5 m"], ["Right angle", "An angle of 90 degrees.", "The corner between the entered sides"]], Math.hypot,
    "Euclid’s Elements contains a proof of the right-triangle relationship commonly called the Pythagorean theorem. The relationship was known in other ancient mathematical traditions as well."),
  shape("trapezium-area-calculator", "Trapezium Area Calculator", "Area (square units)", ["First parallel side", "Second parallel side", "Perpendicular height"], ["8", "4", "3"], "18",
    "Average the parallel sides and multiply by the perpendicular height.", "Parallel sides 8 m and 4 m with height 3 m give (8 + 4) ÷ 2 × 3 = 18 m².", [height, ["Parallel sides", "Sides that remain the same distance apart.", "The 8 m and 4 m sides"]], (a, b, h) => (a + b) * h / 2,
    "Classical geometry compares areas by rearranging or duplicating figures. Two identical trapezia can be paired to form a parallelogram, which yields the modern rule."),
  shape("parallelogram-area-calculator", "Parallelogram Area Calculator", "Area (square units)", ["Base", "Perpendicular height"], ["7", "3"], "21",
    "Multiply the base by the perpendicular height.", "Base 7 m and height 3 m give 21 m².", [height, area], (b, h) => b * h,
    "Euclid compared parallelograms on the same base and between the same parallel lines. Sliding the top edge sideways preserves their height and area."),
  shape("ellipse-area-calculator", "Ellipse Area Calculator", "Area (square units)", ["First semi-axis", "Second semi-axis"], ["4", "2"], "25.1327412287",
    "Multiply π by the two semi-axis lengths.", "An ellipse with semi-axes 4 m and 2 m has area 8π ≈ 25.1327 m².", [["Semi-axis", "Half the length of a principal axis.", "An 8 m full axis has a 4 m semi-axis"], area], (a, b) => Math.PI * a * b,
    "Apollonius investigated ellipses in his ancient work on conic sections. In modern geometry, stretching a circle along one axis gives a practical way to derive the ellipse area formula."),
  definition("regular-polygon-area-calculator", "Regular Polygon Area Calculator", "Math Calculators", "Calculate the area of a polygon with equal sides and angles.",
    [numberInput("sides", "Number of sides", 3, 1000, 1), positive("side", "Side length")],
    ({ sides, side }) => Number(sides) * Number(side) ** 2 / (4 * Math.tan(Math.PI / Number(sides))),
    "Area (square units)", "Regular polygons were central to classical geometry. Archimedes used regular polygons with increasing numbers of sides to approximate the circumference of a circle.",
    "Divide the polygon into identical triangles from its centre. Multiply the side count by side length squared and divide by four times tan(π divided by the side count).",
    [["Regular polygon", "A polygon with equal sides and equal interior angles.", "A square"], ["Apothem", "The perpendicular distance from the centre to a side.", "1 m for a square with side 2 m"], area],
    { values: { sides: "4", side: "2" }, expected: "4", text: "A regular four-sided polygon is a square. With side 2 m, its area is 4 m²." },
    "Enter an integer side count of 3 to 1,000. Use a common length unit.", [sources.geometry, sources.maths], ["circle-area-calculator", "triangle-area-calculator"]),
  shape("cube-volume-calculator", "Cube Volume Calculator", "Volume (cubic units)", ["Edge length"], ["3"], "27",
    "Multiply the edge length by itself three times.", "A cube with a 3 m edge has volume 3³ = 27 m³.", [["Edge", "A line segment shared by two faces.", "3 m"], volume], s => s ** 3,
    history, ["cuboid-volume-calculator", "volume-converter"]),
  shape("cuboid-volume-calculator", "Cuboid Volume Calculator", "Volume (cubic units)", ["Length", "Width", "Height"], ["5", "3", "2"], "30",
    "Multiply length by width by height.", "A 5 m by 3 m by 2 m cuboid has volume 30 m³.", [["Cuboid", "A solid enclosed by six rectangular faces.", "A rectangular box"], volume], (l, w, h) => l * w * h,
    history, ["cube-volume-calculator", "concrete-volume-calculator", "volume-converter"]),
  shape("cylinder-volume-calculator", "Cylinder Volume Calculator", "Volume (cubic units)", ["Radius", "Perpendicular height"], ["2", "3"], "37.6991118431",
    "Multiply the circular base area πr² by the perpendicular height.", "Radius 2 m and height 3 m yield 12π ≈ 37.6991 m³.", [radius, volume], (r, h) => Math.PI * r ** 2 * h,
    solidHistory, ["sphere-volume-calculator", "circle-area-calculator", "volume-converter"]),
  shape("sphere-volume-calculator", "Sphere Volume Calculator", "Volume (cubic units)", ["Radius"], ["3"], "113.097335529",
    "Multiply the cube of the radius by π and by four thirds.", "A sphere of radius 3 m has volume 36π ≈ 113.0973 m³.", [radius, volume], r => 4 * Math.PI * r ** 3 / 3,
    solidHistory, ["cylinder-volume-calculator", "circle-area-calculator", "volume-converter"])
];
