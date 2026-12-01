import { Ingredient } from "../types/Ingredient";

const API_URL = "https://www.themealdb.com/api/json/v1/1";

export async function getIngredients(): Promise<Ingredient[]> {
    const response = await fetch(`${API_URL}/list.php?i=list`);

    if (!response.ok) {
        throw new Error("Failed to fetch ingredients");
    }

    const data = await response.json();

    return data.meals ?? [];
}