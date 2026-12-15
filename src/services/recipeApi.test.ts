import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
    extractIngredients,
    getCategories,
    getMealById,
    getMealsByCategory,
    getMealsByFridgeIngredients,
    getMealsByIngredient,
    splitInstructions,
} from "./recipeApi";
import type { MealCategory, MealDetail, MealSummary } from "@/types/Recipe";

// Les réponses HTTP simulées rendent ces tests déterministes et indépendants du réseau.
// Ils vérifient aussi la fonctionnalité de recherche de recettes à partir du frigo
// en réutilisant l'appel `filter.php?i=<ingredient>` déjà intégré à l'application.
const fetchMock = jest.spyOn(globalThis, "fetch");

afterEach(() => {
    fetchMock.mockReset();
});

function jsonResponse(body: unknown, status = 200): Response {
    // Utilise une vraie réponse pour tester le statut HTTP et l'analyse JSON réels.
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

function mealSummary(idMeal: string, strMeal: string): MealSummary {
    return {
        idMeal,
        strMeal,
        strMealThumb: `https://example.test/${idMeal}.jpg`,
    };
}

function mealDetail(overrides: Partial<MealDetail> = {}): MealDetail {
    return {
        idMeal: "52772",
        strMeal: "Teriyaki Chicken Casserole",
        strCategory: "Chicken",
        strArea: "Japanese",
        strInstructions: "Cook the chicken.",
        strMealThumb: "https://example.test/meal.jpg",
        ...overrides,
    };
}

describe("TheMealDB endpoints", () => {
    it("loads categories and returns an empty list when the API has none", async () => {
        const categories: MealCategory[] = [
            {
                idCategory: "1",
                strCategory: "Beef",
                strCategoryThumb: "https://example.test/beef.jpg",
                strCategoryDescription: "Beef recipes",
            },
        ];
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ categories }))
            .mockResolvedValueOnce(jsonResponse({ categories: null }));

        await expect(getCategories()).resolves.toEqual(categories);
        await expect(getCategories()).resolves.toEqual([]);
        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            "https://www.themealdb.com/api/json/v1/1/categories.php"
        );
    });

    it("encodes a category name and handles a null meal list", async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ meals: null }));

        await expect(getMealsByCategory("Sea Food & More")).resolves.toEqual([]);
        expect(fetchMock).toHaveBeenCalledWith(
            "https://www.themealdb.com/api/json/v1/1/filter.php?c=Sea%20Food%20%26%20More"
        );
    });

    it("trims and encodes an ingredient name", async () => {
        // Cet appel est celui utilisé par la fonctionnalité de recettes du frigo.
        const meals = [mealSummary("52772", "Teriyaki Chicken Casserole")];
        fetchMock.mockResolvedValueOnce(jsonResponse({ meals }));

        await expect(getMealsByIngredient(" chicken breast ")).resolves.toEqual(meals);
        expect(fetchMock).toHaveBeenCalledWith(
            "https://www.themealdb.com/api/json/v1/1/filter.php?i=chicken%20breast"
        );
    });

    it("loads the first detail result and returns null for an unknown ID", async () => {
        const detail = mealDetail();
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ meals: [detail] }))
            .mockResolvedValueOnce(jsonResponse({ meals: null }));

        await expect(getMealById("52772&unexpected=value")).resolves.toEqual(detail);
        await expect(getMealById("missing")).resolves.toBeNull();
        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            "https://www.themealdb.com/api/json/v1/1/lookup.php?i=52772%26unexpected%3Dvalue"
        );
    });
});

describe("recipes matched to fridge ingredients", () => {
    it("does not make requests when the fridge has no ingredient names", async () => {
        // La fonctionnalité du frigo ne doit pas appeler l'API lorsqu'aucun ingrédient n'est disponible.
        await expect(getMealsByFridgeIngredients([" ", ""])).resolves.toEqual([]);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("deduplicates requests, combines shared recipes, and sorts the results", async () => {
        // La fonctionnalité appelle l'API une fois par ingrédient, puis regroupe
        // les recettes communes et les trie selon le nombre de correspondances.
        const sharedMeal = mealSummary("1", "Shared meal");
        const chickenMeal = mealSummary("2", "Chicken meal");
        const onionMeal = mealSummary("3", "Onion meal");

        fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
            const ingredient = new URL(String(input)).searchParams.get("i");
            const meals =
                ingredient === "chicken"
                    ? [sharedMeal, chickenMeal]
                    : ingredient === "onion"
                      ? [sharedMeal, onionMeal]
                      : null;
            return jsonResponse({ meals });
        });

        const results = await getMealsByFridgeIngredients([
            " chicken ",
            "onion",
            "chicken",
            "garlic",
        ]);

        expect(fetchMock).toHaveBeenCalledTimes(3);
        expect(results).toEqual([
            expect.objectContaining({
                idMeal: "1",
                matchCount: 2,
                matchedIngredients: ["chicken", "onion"],
            }),
            expect.objectContaining({ idMeal: "2", matchCount: 1 }),
            expect.objectContaining({ idMeal: "3", matchCount: 1 }),
        ]);
    });

    it("returns an empty result when every ingredient has no matches", async () => {
        // La fonctionnalité utilise plusieurs appels à l'API ; chaque réponse doit avoir
        // son propre corps, car celui-ci ne peut être lu qu'une fois.
        fetchMock.mockImplementation(async () => jsonResponse({ meals: null }));

        await expect(getMealsByFridgeIngredients(["chicken", "onion"])).resolves.toEqual(
            []
        );
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});

describe("recipe response helpers", () => {
    it("extracts non-empty ingredients from the first through twentieth fields", () => {
        // Vérifie les premiers et derniers champs, les noms vides et les mesures absentes.
        const detail = mealDetail({
            strIngredient1: " Chicken ",
            strMeasure1: " 1 cup ",
            strIngredient2: " ",
            strMeasure2: "ignored",
            strIngredient3: "Salt",
            strIngredient20: "Pepper",
            strMeasure20: "to taste",
        });

        expect(extractIngredients(detail)).toEqual([
            { name: "Chicken", measure: "1 cup" },
            { name: "Salt", measure: "" },
            { name: "Pepper", measure: "to taste" },
        ]);
    });

    it("splits instruction lines and removes numbering, bullets, and punctuation-only lines", () => {
        expect(
            splitInstructions("1. Cut the chicken.\r\n2) Cook it.\n• Serve.\n---")
        ).toEqual(["Cut the chicken.", "Cook it.", "Serve."]);
        expect(splitInstructions(" \r\n---\n")).toEqual([]);
    });
});

describe("API error handling", () => {
    // Ces vérifications garantissent que les erreurs réseau et d'analyse restent visibles par l'interface.
    it("rejects unsuccessful HTTP responses with the endpoint and status", async () => {
        fetchMock.mockResolvedValueOnce(new Response("", { status: 503 }));

        await expect(getCategories()).rejects.toThrow(
            "Erreur API (503) sur categories.php"
        );
    });

    it("propagates network failures", async () => {
        const networkError = new TypeError("Network unavailable");
        fetchMock.mockRejectedValueOnce(networkError);

        await expect(getCategories()).rejects.toBe(networkError);
    });

    it("rejects a successful HTTP response with invalid JSON", async () => {
        fetchMock.mockResolvedValueOnce(new Response("{", { status: 200 }));

        await expect(getCategories()).rejects.toThrow();
    });
});
