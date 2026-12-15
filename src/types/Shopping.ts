import { MealIngredient } from "./Recipe";

export type ShoppingStore = "Carrefour";

export type ShoppingMeasureUnit =
    | "g"
    | "ml"
    | "piece"
    | "cup"
    | "tbsp"
    | "tsp";

export type ShoppingLine = {
    id: string;
    name: string;
    quantity: number | null;
    unit: ShoppingMeasureUnit | null;
    unitLabel?: string;
    unconvertedKey?: string;
    displayQty: string;
    notes: string[];
};

export type ShoppingItem = ShoppingLine & {
    estimatedPrice: number;
    purchased: boolean;
    sourceRecipeIds?: string[];
    plannedMealIds?: string[];
};

export type PlannedMeal = {
    id: string;
    recipeId: string;
    recipeName: string;
    date: string;
    ingredients: MealIngredient[];
};

export type ShoppingPlan = {
    store: ShoppingStore;
    shoppingDate: string;
    shoppingDateManuallySelected: boolean;
    items: ShoppingItem[];
    plannedMeals: PlannedMeal[];
};
