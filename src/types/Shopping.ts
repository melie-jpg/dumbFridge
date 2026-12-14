import { MealIngredient } from "./Recipe";

export type ShoppingStore = "Carrefour";

export type ShoppingItem = {
    name: string;
    measure: string;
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
