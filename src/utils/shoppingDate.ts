import { ShoppingItem } from "@/types/Shopping";

type PlannedMealDate = {
    date: string;
    missingIngredients: string[];
};

export type ShoppingDateInput = {
    items: Pick<ShoppingItem, "name">[];
    plannedMeals?: PlannedMealDate[];
    shoppingIntervalDays?: number;
};

export type ShoppingDateSuggestion = {
    date: Date | null;
    reason: string;
};

export function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function parseLocalDate(value: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    date.setHours(0, 0, 0, 0);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

function normalizeIngredient(name: string): string {
    return name
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function addDays(date: Date, days: number): Date {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() + days);
    return result;
}

function clampToToday(date: Date, today: Date): Date {
    return date.getTime() < today.getTime() ? new Date(today) : date;
}

export function computeSuggestedShoppingDate(
    input: ShoppingDateInput,
    today = new Date()
): ShoppingDateSuggestion {
    const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (input.items.length === 0) {
        return { date: null, reason: "Your shopping list is empty." };
    }

    const shoppingIngredientNames = new Set(
        input.items.map((item) => normalizeIngredient(item.name))
    );
    const firstRelevantMeal = (input.plannedMeals ?? [])
        .filter((meal) => {
            const mealDate = parseLocalDate(meal.date);
            return (
                mealDate !== null &&
                mealDate.getTime() >= localToday.getTime() &&
                meal.missingIngredients.some((name) =>
                    shoppingIngredientNames.has(normalizeIngredient(name))
                )
            );
        })
        .sort((a, b) => a.date.localeCompare(b.date))[0];

    let suggestedDate: Date | null = null;
    let reason: string;

    if (firstRelevantMeal) {
        const mealDate = parseLocalDate(firstRelevantMeal.date);
        suggestedDate = mealDate ? addDays(mealDate, -1) : null;
        reason = "The day before the first planned meal that needs a missing ingredient.";
    } else if (
        input.shoppingIntervalDays !== undefined &&
        Number.isInteger(input.shoppingIntervalDays) &&
        input.shoppingIntervalDays >= 2 &&
        input.shoppingIntervalDays <= 7
    ) {
        suggestedDate = addDays(localToday, input.shoppingIntervalDays);
        reason = `Based on your selected interval of ${input.shoppingIntervalDays} days.`;
    } else {
        return {
            date: null,
            reason: "Set your shopping frequency in Settings to get a suggested date.",
        };
    }

    if (!suggestedDate) {
        return { date: null, reason: "A valid meal date was not available to calculate a suggestion." };
    }

    suggestedDate = clampToToday(suggestedDate, localToday);

    return { date: suggestedDate, reason };
}
