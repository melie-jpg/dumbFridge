import { Ingredient } from "./Ingredient";

export const DIETS = ["No restrictions", "Vegetarian", "Vegan", "Pescatarian", "Halal", "Kosher", "Gluten-free"] as const;

export type Diet = typeof DIETS[number];

export type Preferences = {
    allergies: Ingredient[];
    diet: Diet;
    shoppingIntervalDays?: number;
};