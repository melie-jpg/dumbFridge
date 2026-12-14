import { Food } from "@/types/Food";
import { MealIngredient } from "@/types/Recipe";
import { ShoppingItem } from "@/types/Shopping";

export const SHOPPING_STORE = "Carrefour";

// Prix indicatifs de Carrefour utilisés lorsque aucun prix live n'est disponible.
const CARREFOUR_ESTIMATED_PRICES: Record<string, number> = {
    chicken: 6.49,
    beef: 9.95,
    pork: 5.49,
    fish: 8.90,
    salmon: 12.50,
    eggs: 3.20,
    milk: 1.35,
    cheese: 2.90,
    butter: 2.45,
    onion: 1.80,
    garlic: 1.20,
    tomato: 2.60,
    tomatoes: 2.60,
    potato: 2.20,
    potatoes: 2.20,
    carrot: 1.50,
    rice: 2.80,
    pasta: 1.65,
    bread: 1.90,
    flour: 1.45,
    sugar: 1.60,
    oil: 4.20,
    olive: 7.50,
    lettuce: 1.75,
    cucumber: 1.90,
    pepper: 2.30,
    "bell pepper": 2.30,
};

const normalizeName = (name: string) =>
    name
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

const UNIT_ALIASES: Record<string, string> = {
    g: "g",
    gram: "g",
    grams: "g",
    kg: "kg",
    kilogram: "kg",
    kilograms: "kg",
    mg: "mg",
    milligram: "mg",
    milligrams: "mg",
    ml: "ml",
    milliliter: "ml",
    milliliters: "ml",
    millilitre: "ml",
    millilitres: "ml",
    l: "l",
    liter: "l",
    liters: "l",
    litre: "l",
    litres: "l",
    tsp: "tsp",
    teaspoon: "tsp",
    teaspoons: "tsp",
    tbsp: "tbsp",
    tablespoon: "tbsp",
    tablespoons: "tbsp",
    cup: "cup",
    cups: "cup",
    oz: "oz",
    ounce: "oz",
    ounces: "oz",
    lb: "lb",
    lbs: "lb",
    pound: "lb",
    pounds: "lb",
    clove: "clove",
    cloves: "clove",
    can: "can",
    cans: "can",
    piece: "piece",
    pieces: "piece",
    slice: "slice",
    slices: "slice",
    whole: "whole",
    wholes: "whole",
    pinch: "pinch",
    pinches: "pinch",
    bunch: "bunch",
    bunches: "bunch",
    bottle: "bottle",
    bottles: "bottle",
    jar: "jar",
    jars: "jar",
    packet: "packet",
    packets: "packet",
    package: "package",
    packages: "package",
    bag: "bag",
    bags: "bag",
    sprig: "sprig",
    sprigs: "sprig",
    stalk: "stalk",
    stalks: "stalk",
    head: "head",
    heads: "head",
    dash: "dash",
    dashes: "dash",
    drop: "drop",
    drops: "drop",
    serving: "serving",
    servings: "serving",
    fillet: "fillet",
    fillets: "fillet",
    handful: "handful",
    handfuls: "handful",
};

const SHORT_UNITS = new Set(["g", "kg", "mg", "ml", "l", "tsp", "tbsp", "oz", "lb"]);
const PLURAL_UNITS: Record<string, string> = {
    bunch: "bunches",
    pinch: "pinches",
};

function parseQuantity(value: string): { amount: number; unit: string } | null {
    const match = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*?)$/.exec(value.trim());
    if (!match) return null;

    const quantity = match[1].replace(",", ".");
    const mixedFraction = /^(\d+)\s+(\d+)\/(\d+)$/.exec(quantity);
    const fraction = /^(\d+)\/(\d+)$/.exec(quantity);
    let amount: number;

    if (mixedFraction) {
        const denominator = Number(mixedFraction[3]);
        if (denominator === 0) return null;
        amount = Number(mixedFraction[1]) + Number(mixedFraction[2]) / denominator;
    } else if (fraction) {
        const denominator = Number(fraction[2]);
        if (denominator === 0) return null;
        amount = Number(fraction[1]) / denominator;
    } else {
        amount = Number(quantity);
    }

    const rawUnit = normalizeName(match[2]).replace(/\./g, "").trim();
    if (rawUnit && !UNIT_ALIASES[rawUnit]) return null;
    return { amount, unit: UNIT_ALIASES[rawUnit] ?? "" };
}

function formatQuantity(amount: number, unit: string): string {
    const rounded = Number(amount.toFixed(3));
    const formattedAmount = String(rounded);
    const formattedUnit =
        unit && !SHORT_UNITS.has(unit) && rounded !== 1
            ? PLURAL_UNITS[unit] ?? `${unit}s`
            : unit;
    return [formattedAmount, formattedUnit].filter(Boolean).join(" ");
}

export function mergeShoppingMeasures(first: string, second: string): string {
    if (!first.trim()) return second.trim();
    if (!second.trim()) return first.trim();

    const groupedQuantities = new Map<string, number>();
    const otherMeasures = new Map<string, string>();

    for (const component of [...first.split(" + "), ...second.split(" + ")]) {
        const measure = component.trim();
        if (!measure) continue;

        const parsed = parseQuantity(measure);
        if (parsed) {
            groupedQuantities.set(
                parsed.unit,
                (groupedQuantities.get(parsed.unit) ?? 0) + parsed.amount
            );
        } else {
            const key = normalizeName(measure);
            if (!otherMeasures.has(key)) otherMeasures.set(key, measure);
        }
    }

    return [
        ...Array.from(groupedQuantities, ([unit, amount]) => formatQuantity(amount, unit)),
        ...otherMeasures.values(),
    ].join(" + ");
}

// Certaines recettes TheMealDB utilisent une forme précise tandis que la liste
// des ingrédients du frigo utilise une forme plus générale.
export function canonicalIngredientName(name: string): string {
    const normalizedName = normalizeName(name)
        .replace(/\b(fresh|frozen|minced|ground|sliced|chopped|diced|crushed)\b/g, " ")
        .replace(/\b(boneless|skinless|breasts?|thighs?|fillets?)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const aliases: Record<string, string> = {
        chicken: "chicken",
        beef: "beef",
        pork: "pork",
        garlic: "garlic",
        ginger: "ginger",
        rice: "rice",
        onion: "onion",
        tomato: "tomato",
        tomatoes: "tomato",
        potato: "potato",
        potatoes: "potato",
        carrot: "carrot",
        carrots: "carrot",
        pepper: "pepper",
        peppers: "pepper",
        egg: "egg",
        eggs: "egg",
    };

    if (aliases[normalizedName]) return aliases[normalizedName];
    if (aliases[normalizedName.replace(/s$/, "")]) {
        return aliases[normalizedName.replace(/s$/, "")];
    }

    const canonicalWords = normalizedName.split(" ");
    for (const [word, canonical] of Object.entries(aliases)) {
        if (canonicalWords.includes(word) || canonicalWords.includes(word.replace(/s$/, ""))) {
            return canonical;
        }
    }

    return normalizedName;
}

export function estimateCarrefourPrice(name: string): number {
    const normalizedName = normalizeName(name);
    const exactPrice = Object.entries(CARREFOUR_ESTIMATED_PRICES).find(
        ([ingredient]) => normalizeName(ingredient) === normalizedName
    );

    if (exactPrice) return exactPrice[1];

    const partialPrice = Object.entries(CARREFOUR_ESTIMATED_PRICES).find(
        ([ingredient]) => normalizedName.includes(normalizeName(ingredient))
    );

    return partialPrice?.[1] ?? 2.50;
}

export function calculateMissingShoppingItems(
    recipeIngredients: MealIngredient[],
    fridgeFoods: Food[]
): ShoppingItem[] {
    const fridgeNames = new Set(
        fridgeFoods.map((food) => canonicalIngredientName(food.ingredient.strIngredient))
    );
    const items = new Map<string, ShoppingItem>();

    for (const ingredient of recipeIngredients) {
        const canonicalName = canonicalIngredientName(ingredient.name);
        if (fridgeNames.has(canonicalName)) continue;

        const existing = items.get(canonicalName);
        if (existing) {
            items.set(canonicalName, {
                ...existing,
                measure: mergeShoppingMeasures(existing.measure, ingredient.measure),
            });
            continue;
        }

        items.set(canonicalName, {
            name: ingredient.name,
            measure: ingredient.measure,
            estimatedPrice: estimateCarrefourPrice(ingredient.name),
            purchased: false,
        });
    }

    return Array.from(items.values()).sort((a, b) => a.name.localeCompare(b.name));
}
