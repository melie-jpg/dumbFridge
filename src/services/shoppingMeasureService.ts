import {
    getIngredientRule,
    INGREDIENT_ALIASES,
    type IngredientRule,
} from "./shoppingIngredientRules";
import type { ShoppingLine, ShoppingMeasureUnit } from "@/types/Shopping";

export type ParsedMeasure = {
    qty: number | null;
    unit: ShoppingMeasureUnit | null;
    note: string;
};

export type ShoppingMeasureInput = {
    name: string;
    measure: string;
};

type DetailedMeasure = ParsedMeasure & {
    sourceUnit?: string;
    unitLabel?: string;
    original: string;
    isUnconverted: boolean;
};

type ResolvedMeasure = {
    qty: number | null;
    unit: ShoppingMeasureUnit | null;
    unitLabel?: string;
    note: string;
    unconvertedKey?: string;
};

type LineGroup = {
    canonicalName: string;
    name: string;
    quantity: number | null;
    unit: ShoppingMeasureUnit | null;
    unitLabel?: string;
    notes: string[];
    unconvertedKey?: string;
};

const FRACTION_VALUES: Record<string, number> = {
    "¼": 0.25,
    "½": 0.5,
    "¾": 0.75,
    "⅓": 1 / 3,
    "⅔": 2 / 3,
    "⅛": 0.125,
    "⅜": 0.375,
    "⅝": 0.625,
    "⅞": 0.875,
};

const MILLILITERS_PER_CUP = 240;

const PREPARATION_PATTERNS = [
    /\bthinly\s+sliced\b/gi,
    /\bcut\s+into(?:\s+[\w-]+){1,5}\b/gi,
    /\b(?:large|medium|small|finely|roughly|freshly)\b/gi,
    /\b(?:chopped|diced|minced|grated|crushed|peeled|sliced|ground|fresh|frozen)\b/gi,
    /\bto\s+taste\b/gi,
];

const VOLUME_UNITS: Record<string, number> = {
    cup: MILLILITERS_PER_CUP,
    cups: MILLILITERS_PER_CUP,
    tbs: 15,
    tbsp: 15,
    tblsp: 15,
    tablespoon: 15,
    tablespoons: 15,
    tsp: 5,
    teaspoon: 5,
    teaspoons: 5,
    "fl oz": 30,
    "fluid ounce": 30,
    "fluid ounces": 30,
    ml: 1,
    milliliter: 1,
    milliliters: 1,
    millilitre: 1,
    millilitres: 1,
    cl: 10,
    dl: 100,
    l: 1000,
    liter: 1000,
    liters: 1000,
    litre: 1000,
    litres: 1000,
};

const KITCHEN_UNITS_BY_SOURCE: Record<string, "cup" | "tbsp" | "tsp"> = {
    tbs: "tbsp",
    tbsp: "tbsp",
    tblsp: "tbsp",
    tablespoon: "tbsp",
    tablespoons: "tbsp",
    tsp: "tsp",
    teaspoon: "tsp",
    teaspoons: "tsp",
};

const MEASURE_UNIT_ALIASES: Record<string, string> = {
    tsps: "tsp",
    tbsps: "tbsp",
    tblsps: "tblsp",
};

const VOLUME_DISPLAY_FACTORS: Record<"ml" | "cup" | "tbsp" | "tsp", number> = {
    ml: 1,
    cup: MILLILITERS_PER_CUP,
    tbsp: 15,
    tsp: 5,
};

const WEIGHT_UNITS: Record<string, number> = {
    g: 1,
    gram: 1,
    grams: 1,
    kg: 1000,
    kilogram: 1000,
    kilograms: 1000,
    mg: 0.001,
    milligram: 0.001,
    milligrams: 0.001,
    oz: 28.35,
    ounce: 28.35,
    ounces: 28.35,
    lb: 454,
    lbs: 454,
    pound: 454,
    pounds: 454,
};

const PIECE_UNITS: Record<string, string> = {
    piece: "piece",
    pieces: "piece",
    pc: "piece",
    pcs: "piece",
    whole: "whole",
    clove: "clove",
    cloves: "clove",
    can: "can",
    cans: "can",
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
    slice: "slice",
    slices: "slice",
    fillet: "fillet",
    fillets: "fillet",
    handful: "handful",
    handfuls: "handful",
    serving: "serving",
    servings: "serving",
};

const NOTE_ONLY_UNITS = new Set(["pinch", "pinches", "dash", "dashes", "garnish"]);
const COMMON_KITCHEN_UNITS = new Set([
    "cup",
    "cups",
    "tbs",
    "tbsp",
    "tblsp",
    "tablespoon",
    "tablespoons",
    "tsp",
    "teaspoon",
    "teaspoons",
    "fl oz",
    "fluid ounce",
    "fluid ounces",
]);

function normalizeText(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9\s-]/g, " ")
        .replace(/-/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizeMeasureUnitPhrase(value: string): string {
    return normalizeText(value)
        .replace(/^tea spoons?\b/, (unit) =>
            unit === "tea spoon" ? "teaspoon" : "teaspoons"
        )
        .replace(/^table spoons?\b/, (unit) =>
            unit === "table spoon" ? "tablespoon" : "tablespoons"
        );
}

function singularize(value: string): string {
    const irregular: Record<string, string> = {
        leaves: "leaf",
        potatoes: "potato",
        tomatoes: "tomato",
    };
    if (irregular[value]) return irregular[value];
    if (value.endsWith("ies") && value.length > 4) {
        return `${value.slice(0, -3)}y`;
    }
    if (value.endsWith("oes") && value.length > 4) {
        return value.slice(0, -2);
    }
    if (
        value.endsWith("s") &&
        !value.endsWith("ss") &&
        !value.endsWith("us") &&
        !value.endsWith("is")
    ) {
        return value.slice(0, -1);
    }
    return value;
}

export function normalizeIngredientName(name: string): string {
    const normalized = normalizeText(name);
    const exactAlias = INGREDIENT_ALIASES[normalized];
    if (exactAlias) return exactAlias;

    const cleaned = normalized
        .replace(
            /\b(?:fresh|frozen|minced|ground|sliced|chopped|diced|crushed|grated|peeled|boneless|skinless|breasts?|thighs?|fillets?|cloves?)\b/g,
            " "
        )
        .replace(/\s+/g, " ")
        .trim();
    const cleanedAlias = INGREDIENT_ALIASES[cleaned];
    if (cleanedAlias) return cleanedAlias;
    const singular = singularize(cleaned);
    return INGREDIENT_ALIASES[singular] ?? singular;
}

function cleanNotes(notes: string[]): string[] {
    const seen = new Set<string>();
    return notes
        .map((note) => note.trim().toLowerCase().replace(/\s+/g, " "))
        .filter((note) => {
            if (!note || seen.has(note)) return false;
            seen.add(note);
            return true;
        });
}

function splitNotes(note: string): string[] {
    const parts: string[] = [];
    let current = "";
    for (let index = 0; index < note.length; index += 1) {
        const character = note[index];
        const isDecimalComma =
            character === "," &&
            /\d/.test(note[index - 1] ?? "") &&
            /\d/.test(note[index + 1] ?? "");
        if (character === "," && !isDecimalComma) {
            parts.push(current);
            current = "";
        } else {
            current += character;
        }
    }
    parts.push(current);
    return parts;
}

export function mergeShoppingNotes(first: string[], second: string[]): string[] {
    const regularNotes = new Set<string>();
    const unconvertedCounts = new Map<string, number>();
    const kitchenMeasureCounts = new Map<string, number>();

    for (const note of [...first, ...second]) {
        const unconverted = /^not converted:\s*(.+?)(?:\s+\(x(\d+)\))?$/.exec(note);
        if (unconverted) {
            const key = unconverted[1].trim();
            const count = Number(unconverted[2] ?? 1);
            unconvertedCounts.set(key, (unconvertedCounts.get(key) ?? 0) + count);
        } else if (
            /\b(?:cups?|tbs|tbsp|tblsp|tablespoons?|tsp|teaspoons?|fl\s*oz|fluid ounces?)\b/i.test(
                note
            )
        ) {
            const repeatedMeasure = /^(.*?)(?:\s+\(x(\d+)\))?$/.exec(note);
            if (repeatedMeasure) {
                const key = repeatedMeasure[1].trim();
                const count = Number(repeatedMeasure[2] ?? 1);
                kitchenMeasureCounts.set(
                    key,
                    (kitchenMeasureCounts.get(key) ?? 0) + count
                );
            }
        } else if (note.trim()) {
            regularNotes.add(note.trim());
        }
    }

    return [
        ...regularNotes,
        ...Array.from(unconvertedCounts, ([measure, count]) =>
            count > 1
                ? `not converted: ${measure} (x${count})`
                : `not converted: ${measure}`
        ),
        ...Array.from(kitchenMeasureCounts, ([measure, count]) =>
            count > 1 ? `${measure} (x${count})` : measure
        ),
    ];
}

function parseNumber(value: string): number | null {
    const normalized = value.trim().replace(",", ".");
    const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(normalized);
    if (mixed) {
        const denominator = Number(mixed[3]);
        return denominator ? Number(mixed[1]) + Number(mixed[2]) / denominator : null;
    }

    const mixedUnicode = /^(\d+)\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/.exec(value.trim());
    if (mixedUnicode) {
        return Number(mixedUnicode[1]) + FRACTION_VALUES[mixedUnicode[2]];
    }

    const fraction = /^(\d+)\/(\d+)$/.exec(normalized);
    if (fraction) {
        const denominator = Number(fraction[2]);
        return denominator ? Number(fraction[1]) / denominator : null;
    }

    if (FRACTION_VALUES[normalized] !== undefined) return FRACTION_VALUES[normalized];
    const amount = Number(normalized);
    return Number.isFinite(amount) ? amount : null;
}

function extractNotes(value: string): { remaining: string; notes: string[] } {
    let remaining = value.toLowerCase();
    const notes: string[] = [];

    for (const pattern of PREPARATION_PATTERNS) {
        remaining = remaining.replace(pattern, (match) => {
            notes.push(match.replace(/\s+/g, " ").trim());
            return " ";
        });
    }

    return {
        remaining: remaining.replace(/\s+/g, " ").trim(),
        notes: cleanNotes(notes),
    };
}

function parseMeasureDetailed(raw: string, ingredientName = ""): DetailedMeasure {
    const original = raw.trim();
    const { remaining, notes } = extractNotes(original);
    const numberPattern =
        "(?:\\d+\\s+\\d+\\/\\d+|\\d+\\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+\\/\\d+|[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+(?:[.,]\\d+)?)";
    const quantityRegex = new RegExp(
        `^(${numberPattern}(?:\\s*[-–]\\s*${numberPattern})?)(?:\\s*-\\s*)?(.*)$`,
        "i"
    );
    const match = quantityRegex.exec(remaining);

    if (!match) {
        const note = cleanNotes([...notes, original]).join(", ");
        const noteOnlyMeasure =
            /^(?:a\s+)?(?:pinch|dash)(?:\s+of\s+.+)?$/.test(normalizeText(original)) ||
            /^(?:(?:for|as)\s+)?garnish(?:\s+of\s+.+)?$/.test(normalizeText(original));
        return {
            qty: null,
            unit: null,
            note,
            original,
            isUnconverted: notes.length === 0 && !noteOnlyMeasure,
        };
    }

    const quantityText = match[1];
    const rangeParts = quantityText.split(/\s*[-–]\s*/);
    const parsedParts = rangeParts.map(parseNumber);
    if (parsedParts.some((value) => value === null)) {
        return {
            qty: null,
            unit: null,
            note: original.toLowerCase(),
            original,
            isUnconverted: true,
        };
    }

    const numericValues = parsedParts as number[];
    // Choose the upper end of a range so the shopping list does not understate it.
    const qty = Math.max(...numericValues);
    if (numericValues.length > 1) {
        notes.push(`range ${quantityText.replace(/\s+/g, "")}`);
    }

    let rest = match[2].replace(/^\s*-\s*/, "").trim();
    const normalizedRest = normalizeMeasureUnitPhrase(rest);
    if (normalizedRest.startsWith("fl oz ") || normalizedRest === "fl oz") {
        const tail = normalizedRest
            .slice("fl oz".length)
            .trim()
            .replace(/^of(?:\s+.*)?$/, "");
        return {
            qty: qty * 30,
            unit: "ml",
            note: cleanNotes([...notes, tail]).join(", "),
            sourceUnit: "fl oz",
            original,
            isUnconverted: false,
        };
    }
    if (normalizedRest.startsWith("fluid ounce")) {
        const tail = normalizedRest
            .replace(/^fluid ounces?/, "")
            .trim()
            .replace(/^of(?:\s+.*)?$/, "");
        return {
            qty: qty * 30,
            unit: "ml",
            note: cleanNotes([...notes, tail]).join(", "),
            sourceUnit: "fl oz",
            original,
            isUnconverted: false,
        };
    }

    const unitMatch = /^([a-z]+)(?:\s+(.*))?$/.exec(normalizedRest);
    const parsedUnit = unitMatch?.[1] ?? "";
    const rawUnit = MEASURE_UNIT_ALIASES[parsedUnit] ?? parsedUnit;
    const tail = (unitMatch?.[2] ?? "").replace(/^of(?:\s+.*)?$/, "");
    if (NOTE_ONLY_UNITS.has(rawUnit)) {
        return {
            qty: null,
            unit: null,
            note: cleanNotes([...notes, rawUnit]).join(", "),
            sourceUnit: rawUnit,
            original,
            isUnconverted: false,
        };
    }

    const volumeFactor = VOLUME_UNITS[rawUnit];
    if (volumeFactor !== undefined) {
        return {
            qty: qty * volumeFactor,
            unit: "ml",
            note: cleanNotes([...notes, tail]).join(", "),
            sourceUnit: rawUnit,
            original,
            isUnconverted: false,
        };
    }

    const weightFactor = WEIGHT_UNITS[rawUnit];
    if (weightFactor !== undefined) {
        return {
            qty: qty * weightFactor,
            unit: "g",
            note: cleanNotes([...notes, tail]).join(", "),
            sourceUnit: rawUnit,
            original,
            isUnconverted: false,
        };
    }

    if (PIECE_UNITS[rawUnit]) {
        return {
            qty,
            unit: "piece",
            unitLabel: PIECE_UNITS[rawUnit],
            note: cleanNotes([...notes, tail]).join(", "),
            sourceUnit: rawUnit,
            original,
            isUnconverted: false,
        };
    }

    if (!rawUnit) {
        return {
            qty,
            unit: "piece",
            note: cleanNotes(notes).join(", "),
            original,
            isUnconverted: false,
        };
    }

    if (
        ingredientName &&
        normalizeIngredientName(normalizedRest) === normalizeIngredientName(ingredientName)
    ) {
        return {
            qty,
            unit: "piece",
            unitLabel: "piece",
            note: cleanNotes(notes).join(", "),
            original,
            isUnconverted: false,
        };
    }

    return {
        qty: null,
        unit: null,
        note: original.toLowerCase(),
        sourceUnit: normalizedRest,
        original,
        isUnconverted: true,
    };
}

export function parseMeasure(raw: string): ParsedMeasure {
    const { qty, unit, note } = parseMeasureDetailed(raw);
    return { qty, unit, note };
}

function roundReadableQuantity(quantity: number): number {
    const half = Math.floor(quantity) + 0.5;
    return Math.abs(quantity - half) < 0.000001 ? half : Math.round(quantity);
}

function pluralize(label: string): string {
    if (label === "clove") return "cloves";
    if (label === "leaf") return "leaves";
    if (label === "bunch") return "bunches";
    if (label.endsWith("s")) return label;
    return `${label}s`;
}

export function formatQuantity(
    qty: number,
    unit: ShoppingMeasureUnit,
    ingredientName = "",
    unitLabel?: string
): string {
    const rounded = roundReadableQuantity(qty);
    if (unit === "piece") {
        const pieceQuantity = qty > 0 && rounded === 0 ? 1 : rounded;
        const rule = getIngredientRule(normalizeIngredientName(ingredientName));
        const pieceLabel = rule?.pieceLabel ?? "piece";
        const label =
            unitLabel === "whole"
                ? `whole ${pieceLabel}`
                : unitLabel && unitLabel !== "piece"
                  ? unitLabel
                  : pieceLabel;
        const formattedLabel = pieceQuantity === 1 ? label : pluralize(label);
        return `${String(pieceQuantity).replace(".", ",")} ${formattedLabel}`;
    }

    if (unit === "cup" || unit === "tbsp" || unit === "tsp") {
        const formattedUnit =
            unit === "cup" && rounded !== 1 ? "cups" : unit;
        return `${String(rounded).replace(".", ",")} ${formattedUnit}`;
    }

    let displayQuantity = rounded;
    let displayUnit: string = unit;
    if (rounded >= 1000 && rounded % 500 === 0) {
        displayQuantity = rounded / 1000;
        displayUnit = unit === "g" ? "kg" : "L";
    }
    return `${String(displayQuantity).replace(".", ",")} ${displayUnit}`;
}

export function createShoppingLineId(
    name: string,
    unit: ShoppingMeasureUnit | null,
    unitLabel?: string,
    unconvertedKey?: string
): string {
    return [
        normalizeIngredientName(name),
        unit ?? "note",
        unitLabel ?? "",
        unconvertedKey ?? "",
    ].join("::");
}

function resolveMeasure(
    measure: DetailedMeasure,
    rule: IngredientRule | undefined
): ResolvedMeasure {
    if (measure.qty === null || measure.unit === null) {
        return {
            qty: null,
            unit: null,
            note: measure.isUnconverted && measure.original
                ? `not converted: ${measure.original.toLowerCase()}`
                : measure.note,
            unconvertedKey:
                measure.isUnconverted && measure.original
                    ? normalizeText(measure.original)
                    : undefined,
        };
    }

    if (measure.unit === "piece") {
        return {
            qty: measure.qty,
            unit: "piece",
            unitLabel:
                measure.unitLabel === "piece"
                    ? rule?.pieceLabel ?? "piece"
                    : measure.unitLabel ?? rule?.pieceLabel,
            note: measure.note,
        };
    }

    if (measure.unit === "g") {
        if (rule?.category === "liquid" && rule.gramsPerMilliliter) {
            return {
                qty: measure.qty / rule.gramsPerMilliliter,
                unit: "ml",
                note: measure.note,
            };
        }
        return { qty: measure.qty, unit: "g", note: measure.note };
    }

    if (rule?.category === "liquid") {
        return { qty: measure.qty, unit: "ml", note: measure.note };
    }

    if (rule?.category === "solid" && rule.gramsPerCup) {
        return {
            qty: (measure.qty / MILLILITERS_PER_CUP) * rule.gramsPerCup,
            unit: "g",
            note: measure.note,
        };
    }

    const kitchenUnit = KITCHEN_UNITS_BY_SOURCE[measure.sourceUnit ?? ""];
    if (kitchenUnit) {
        return {
            qty: measure.qty / VOLUME_DISPLAY_FACTORS[kitchenUnit],
            unit: kitchenUnit,
            note: measure.note,
        };
    }

    if (measure.sourceUnit === "ml") {
        return {
            qty: measure.qty,
            unit: "ml",
            note:
                rule?.category === "countable"
                    ? cleanNotes([measure.note, "not converted to pieces"]).join(", ")
                    : measure.note,
        };
    }

    return {
        qty: null,
        unit: null,
        note: COMMON_KITCHEN_UNITS.has(measure.sourceUnit ?? "")
            ? measure.original.toLowerCase()
            : `not converted: ${measure.original.toLowerCase()}`,
        unconvertedKey: measure.sourceUnit ?? normalizeText(measure.original),
    };
}

function addNote(target: Set<string>, note: string): void {
    for (const value of splitNotes(note)) {
        const normalized = value.trim().toLowerCase();
        if (normalized) target.add(normalized);
    }
}

function removeRepeatedIngredientNote(note: string, canonicalName: string): string {
    return cleanNotes(
        splitNotes(note)
            .filter((value) => normalizeIngredientName(value) !== canonicalName)
    ).join(", ");
}

export function aggregateShoppingList(items: ShoppingMeasureInput[]): ShoppingLine[] {
    const groups = new Map<string, LineGroup>();
    const generalNotes = new Map<string, Set<string>>();

    for (const item of items) {
        const canonicalName = normalizeIngredientName(item.name);
        if (!canonicalName) continue;

        const rule = getIngredientRule(canonicalName);
        const measures = item.measure.trim()
            ? item.measure.split(/\s*\+\s*/)
            : [""];

        for (const rawMeasure of measures) {
            const parsed = parseMeasureDetailed(rawMeasure, item.name);
            const resolved = resolveMeasure(parsed, rule);
            const isGeneralNote =
                parsed.qty === null &&
                parsed.unit === null &&
                !parsed.isUnconverted &&
                !resolved.unconvertedKey;

            if (isGeneralNote) {
                const notes = generalNotes.get(canonicalName) ?? new Set<string>();
                addNote(notes, resolved.note);
                generalNotes.set(canonicalName, notes);
                continue;
            }
            if (resolved.qty === 0 && resolved.unit === "piece") continue;

            const key = createShoppingLineId(
                canonicalName,
                resolved.unit,
                resolved.unitLabel,
                resolved.unconvertedKey
            );
            const group = groups.get(key) ?? {
                canonicalName,
                name: canonicalName,
                quantity: null,
                unit: resolved.unit,
                unitLabel: resolved.unitLabel,
                notes: [],
                unconvertedKey: resolved.unconvertedKey,
            };
            if (resolved.qty !== null && resolved.unit !== null) {
                group.quantity = (group.quantity ?? 0) + resolved.qty;
            }
            group.notes = mergeShoppingNotes(
                group.notes,
                cleanNotes(
                    splitNotes(removeRepeatedIngredientNote(resolved.note, canonicalName))
                )
            );
            groups.set(key, group);
        }
    }

    const ingredientNames = new Set(
        Array.from(groups.values(), (group) => group.canonicalName)
    );
    for (const canonicalName of ingredientNames) {
        const volumeEntries = Array.from(groups.entries()).filter(
            ([, group]) =>
                group.canonicalName === canonicalName &&
                group.unit !== null &&
                group.unit in VOLUME_DISPLAY_FACTORS
        );
        const volumeUnits = new Set(volumeEntries.map(([, group]) => group.unit));
        if (volumeUnits.size < 2) continue;

        const quantityInMilliliters = volumeEntries.reduce(
            (total, [, group]) =>
                total +
                (group.quantity ?? 0) *
                    VOLUME_DISPLAY_FACTORS[
                        group.unit as keyof typeof VOLUME_DISPLAY_FACTORS
                    ],
            0
        );
        const notes = volumeEntries.reduce(
            (combined, [, group]) => mergeShoppingNotes(combined, group.notes),
            [] as string[]
        );
        for (const [key] of volumeEntries) groups.delete(key);
        groups.set(createShoppingLineId(canonicalName, "ml"), {
            canonicalName,
            name: canonicalName,
            quantity: quantityInMilliliters,
            unit: "ml",
            notes,
        });
    }

    const rows: ShoppingLine[] = Array.from(groups.values()).map((group) => {
        const notes = group.notes;
        const sharedNotes = generalNotes.get(group.canonicalName);
        const mergedNotes = sharedNotes
            ? mergeShoppingNotes(notes, Array.from(sharedNotes))
            : notes;
        const displayQty =
            group.quantity !== null && group.unit
                ? formatQuantity(
                      group.quantity,
                      group.unit,
                      group.canonicalName,
                      group.unitLabel
                  )
                : "";
        return {
            id: createShoppingLineId(
                group.canonicalName,
                group.unit,
                group.unitLabel,
                group.unconvertedKey
            ),
            name: group.name.charAt(0).toUpperCase() + group.name.slice(1),
            quantity: group.quantity,
            unit: group.unit,
            unitLabel: group.unitLabel,
            unconvertedKey: group.unconvertedKey,
            displayQty,
            notes: mergedNotes,
        };
    });

    for (const [canonicalName, notes] of generalNotes) {
        const hasQuantityRow = rows.some(
            (row) => normalizeIngredientName(row.name) === canonicalName
        );
        if (hasQuantityRow) continue;
        rows.push({
            id: createShoppingLineId(canonicalName, null),
            name: canonicalName.charAt(0).toUpperCase() + canonicalName.slice(1),
            quantity: null,
            unit: null,
            displayQty: "",
            notes: Array.from(notes),
        });
    }

    return rows.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
