import { describe, expect, it } from "@jest/globals";
import {
    aggregateShoppingList,
    formatQuantity,
    normalizeIngredientName,
    parseMeasure,
} from "./shoppingMeasureService";
import { calculateMissingShoppingItems } from "./shoppingService";

describe("parseMeasure", () => {
    it("parses fractions, comma decimals, and measurement ranges", () => {
        expect(parseMeasure("½ tbsp")).toEqual({
            qty: 7.5,
            unit: "ml",
            note: "",
        });
        expect(parseMeasure("1 cup")).toEqual({
            qty: 240,
            unit: "ml",
            note: "",
        });
        expect(parseMeasure("1 cup of milk")).toEqual({
            qty: 240,
            unit: "ml",
            note: "",
        });
        expect(parseMeasure("2,5 ml")).toEqual({
            qty: 2.5,
            unit: "ml",
            note: "",
        });
        expect(parseMeasure("1 1/2 tbsp")).toEqual({
            qty: 22.5,
            unit: "ml",
            note: "",
        });
        expect(parseMeasure("1 fl oz")).toEqual({
            qty: 30,
            unit: "ml",
            note: "",
        });
        expect(parseMeasure("2-3")).toEqual({
            qty: 3,
            unit: "piece",
            note: "range 2-3",
        });
    });

    it("turns preparation words into notes instead of units", () => {
        expect(parseMeasure("1 Large Chopped")).toEqual({
            qty: 1,
            unit: "piece",
            note: "large, chopped",
        });
        expect(parseMeasure("8-ounce sliced")).toEqual({
            qty: 226.8,
            unit: "g",
            note: "sliced",
        });
    });

    it("keeps qualitative measures as notes", () => {
        expect(parseMeasure("To taste")).toEqual({
            qty: null,
            unit: null,
            note: "to taste",
        });
        expect(parseMeasure("pinch")).toEqual({
            qty: null,
            unit: null,
            note: "pinch",
        });
    });

    it("preserves an unrecognized measure in its note", () => {
        expect(parseMeasure("some amount")).toEqual({
            qty: null,
            unit: null,
            note: "some amount",
        });
    });
});

describe("ingredient normalization and shopping aggregation", () => {
    it("normalizes the requested ingredient aliases without merging stock into meat", () => {
        expect(normalizeIngredientName("Cilantro")).toBe("coriander leaves");
        expect(normalizeIngredientName("Heavy cream")).toBe("cream");
        expect(normalizeIngredientName("Ground turmeric")).toBe("turmeric powder");
        expect(normalizeIngredientName("Vegetable oil")).toBe("oil");
        expect(normalizeIngredientName("Sesame Seed Burger Buns")).toBe("buns");
        expect(normalizeIngredientName("Buns")).toBe("buns");
        expect(normalizeIngredientName("Chicken stock")).toBe("chicken stock");
        expect(normalizeIngredientName("Chicken breasts")).toBe("chicken");
    });

    it("sums only compatible measures and never puts a plus in the display quantity", () => {
        const rows = aggregateShoppingList([
            { name: "garlic", measure: "7 cloves" },
            { name: "garlic", measure: "16 ml" },
            { name: "onion", measure: "2" },
            { name: "onions", measure: "300 g" },
        ]);

        expect(rows.map((row) => row.displayQty)).toEqual(
            expect.arrayContaining(["7 cloves", "16 ml", "2 onions", "300 g"])
        );
        expect(rows.every((row) => !row.displayQty.includes("+"))).toBe(true);
        expect(rows.find((row) => row.displayQty === "16 ml")?.notes).toContain(
            "not converted to pieces"
        );
    });

    it("adds matching spoon units and normalizes mixed volume units", () => {
        const spoonRows = aggregateShoppingList([
            { name: "coriander seed", measure: "2 tsp" },
            { name: "coriander seed", measure: "1 tsp" },
        ]);
        expect(spoonRows).toHaveLength(1);
        expect(spoonRows[0].displayQty).toBe("3 tsp");

        const mixedRows = aggregateShoppingList([
            { name: "coriander seed", measure: "15 ml" },
            { name: "coriander seed", measure: "3 tsp" },
        ]);
        expect(mixedRows).toHaveLength(1);
        expect(mixedRows[0].displayQty).toBe("30 ml");
    });

    it("adds common teaspoon spellings and plus-separated measures consistently", () => {
        const rows = aggregateShoppingList([
            { name: "salt", measure: "2 tea spoons" },
            { name: "salt", measure: "1 tsp+1 teaspoon" },
        ]);

        expect(rows).toHaveLength(1);
        expect(rows[0].displayQty).toBe("4 tsp");
    });

    it("does not round a fractional countable ingredient down to zero", () => {
        const cabbage = aggregateShoppingList([
            { name: "cabbage", measure: "1/4" },
        ]);
        expect(cabbage[0].displayQty).toBe("1 cabbage");

        const zeroCabbage = aggregateShoppingList([
            { name: "cabbage", measure: "0" },
        ]);
        expect(zeroCabbage).toHaveLength(0);
    });

    it("aggregates preparation variants of the same countable ingredient", () => {
        const garlicRows = aggregateShoppingList([
            { name: "garlic", measure: "7 cloves" },
            { name: "garlic", measure: "3 Cloves Crushed" },
            { name: "garlic", measure: "8 cloves chopped" },
            { name: "garlic", measure: "2 chopped" },
        ]);
        const cloves = garlicRows.find((row) => row.unit === "piece");

        expect(cloves?.displayQty).toBe("20 cloves");
        expect(cloves?.notes).toEqual(["crushed", "chopped"]);

        const onion = aggregateShoppingList([
            { name: "onion", measure: "1 Large Chopped" },
        ])[0];
        expect(onion.displayQty).toBe("1 onion");
        expect(onion.notes).toEqual(["large", "chopped"]);
    });

    it("converts cups using ingredient-specific densities", () => {
        const rows = aggregateShoppingList([
            { name: "milk", measure: "1 cup" },
            { name: "Parmesan", measure: "1 cup grated" },
            { name: "flour", measure: "1 cup" },
            { name: "rice", measure: "1 cup" },
        ]);

        expect(rows.find((row) => row.name === "Milk")?.displayQty).toBe("240 ml");
        expect(rows.find((row) => row.name === "Parmesan")?.displayQty).toBe("100 g");
        expect(rows.find((row) => row.name === "Flour")?.displayQty).toBe("125 g");
        expect(rows.find((row) => row.name === "Rice")?.displayQty).toBe("185 g");
    });

    it("creates normalized shopping rows from recipe ingredients", () => {
        const items = calculateMissingShoppingItems(
            [
                { name: "Cilantro", measure: "1 cup" },
                { name: "Coriander", measure: "20 g" },
            ],
            []
        );

        expect(items).toHaveLength(1);
        expect(items[0].name).toBe("Coriander leaves");
        expect(items[0].displayQty).toBe("36 g");
        expect(items[0].displayQty).not.toContain("+");
    });

    it("carries shared notes onto a measured ingredient and preserves piece/volume lines", () => {
        const saltRows = aggregateShoppingList([
            { name: "salt", measure: "To taste" },
            { name: "salt", measure: "7,5 ml" },
        ]);
        expect(saltRows).toHaveLength(1);
        expect(saltRows[0].displayQty).toBe("7,5 ml");
        expect(saltRows[0].notes).toContain("to taste");

        const chickenRows = aggregateShoppingList([
            { name: "chicken", measure: "1 whole" },
            { name: "chicken", measure: "800 ml" },
            { name: "chicken stock", measure: "800 ml" },
        ]);
        expect(chickenRows.map((row) => row.displayQty)).toEqual(
            expect.arrayContaining(["1 whole chicken", "800 ml"])
        );
        expect(chickenRows.filter((row) => row.name === "Chicken stock")).toHaveLength(1);
    });

    it("preserves fallback measures without mislabeling kitchen units", () => {
        const rows = aggregateShoppingList([
            { name: "unlisted herb", measure: "1 cup" },
            { name: "unlisted herb", measure: "1 cup" },
        ]);

        expect(rows).toHaveLength(1);
        expect(rows[0].displayQty).toBe("");
        expect(rows[0].notes).toContain("1 cup (x2)");

        const spoonMeasure = aggregateShoppingList([
            { name: "unlisted herb", measure: "1 tbsp" },
        ])[0];
        expect(spoonMeasure.displayQty).toBe("1 tbsp");
        expect(spoonMeasure.notes.join(", ")).not.toContain("not converted");

        const pinch = aggregateShoppingList([
            { name: "salt", measure: "1 pinch" },
        ])[0];
        expect(pinch.notes).toEqual(["pinch"]);
    });

    it("formats readable metric quantities with half steps only", () => {
        expect(formatQuantity(453.6, "g")).toBe("454 g");
        expect(formatQuantity(1.5, "ml")).toBe("1,5 ml");
        expect(formatQuantity(2500, "g")).toBe("2,5 kg");
        expect(formatQuantity(1250, "g")).toBe("1250 g");
    });
});
