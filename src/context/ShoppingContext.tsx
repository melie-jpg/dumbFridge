import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    calculateMissingShoppingItems,
    canonicalIngredientName,
    mergeShoppingMeasures,
} from "@/services/shoppingService";
import { Food } from "@/types/Food";
import { MealIngredient } from "@/types/Recipe";
import { PlannedMeal, ShoppingItem, ShoppingPlan } from "@/types/Shopping";
import { formatLocalDate, parseLocalDate } from "@/utils/shoppingDate";

const STORAGE_KEY = "@dumbfridge/shopping-plan";

type ShoppingContextType = {
    plan: ShoppingPlan;
    loading: boolean;
    addRecipeIngredients: (
        recipeId: string,
        recipeIngredients: MealIngredient[],
        fridgeFoods: Food[]
    ) => number;
    addPlannedMeal: (
        recipeId: string,
        recipeName: string,
        date: string,
        recipeIngredients: MealIngredient[]
    ) => void;
    removePlannedMeal: (plannedMealId: string) => void;
    setShoppingDate: (shoppingDate: string, manuallySelected?: boolean) => void;
    togglePurchased: (itemName: string) => void;
    removeItem: (itemName: string) => void;
    clearPlan: () => void;
};

const ShoppingContext = createContext<ShoppingContextType | undefined>(undefined);

function getDefaultShoppingDate(): string {
    return "";
}

function mergeShoppingItems(
    currentItems: ShoppingItem[],
    incomingItems: ShoppingItem[],
    recipeId: string,
    plannedMealId?: string
): ShoppingItem[] {
    const itemsByName = new Map<string, ShoppingItem>();

    for (const item of currentItems) {
        const key = canonicalIngredientName(item.name);
        const existing = itemsByName.get(key);

        if (!existing) {
            itemsByName.set(key, item);
            continue;
        }

        itemsByName.set(key, {
            ...existing,
            measure: mergeShoppingMeasures(existing.measure, item.measure),
            purchased: existing.purchased && item.purchased,
            sourceRecipeIds: Array.from(
                new Set([
                    ...(existing.sourceRecipeIds ?? []),
                    ...(item.sourceRecipeIds ?? []),
                ])
            ),
            plannedMealIds: Array.from(
                new Set([
                    ...(existing.plannedMealIds ?? []),
                    ...(item.plannedMealIds ?? []),
                ])
            ),
        });
    }

    for (const item of incomingItems) {
        const key = canonicalIngredientName(item.name);
        const existing = itemsByName.get(key);
        const sourceRecipeIds = existing?.sourceRecipeIds ?? [];
        const plannedMealIds = existing?.plannedMealIds ?? [];

        if (!existing) {
            itemsByName.set(key, {
                ...item,
                sourceRecipeIds: plannedMealId ? [] : [recipeId],
                plannedMealIds: plannedMealId ? [plannedMealId] : [],
            });
            continue;
        }

        if (plannedMealId) {
            if (plannedMealIds.includes(plannedMealId)) continue;

            const recipeAlreadyAddedManually = sourceRecipeIds.includes(recipeId);
            const recipeAlreadyPlanned = plannedMealIds.some((id) =>
                id.startsWith(`${recipeId}::`)
            );
            const reuseManualQuantity =
                recipeAlreadyAddedManually && !recipeAlreadyPlanned;

            itemsByName.set(key, {
                ...existing,
                measure: reuseManualQuantity
                    ? existing.measure
                    : mergeShoppingMeasures(existing.measure, item.measure),
                purchased: reuseManualQuantity ? existing.purchased : false,
                plannedMealIds: [...plannedMealIds, plannedMealId],
            });
            continue;
        }

        const alreadyAdded = sourceRecipeIds.includes(recipeId) ||
            plannedMealIds.some((id) => id.startsWith(`${recipeId}::`));
        if (alreadyAdded) continue;

        itemsByName.set(key, {
            ...existing,
            measure: mergeShoppingMeasures(existing.measure, item.measure),
            purchased: false,
            sourceRecipeIds: [...sourceRecipeIds, recipeId],
        });
    }

    return Array.from(itemsByName.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
    );
}

export function ShoppingProvider({ children }: { children: ReactNode }) {
    const [plan, setPlan] = useState<ShoppingPlan>({
        store: "Carrefour",
        shoppingDate: getDefaultShoppingDate(),
        shoppingDateManuallySelected: false,
        items: [],
        plannedMeals: [],
    });
    const [loading, setLoading] = useState(true);
    const hasLoaded = useRef(false);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY)
            .then((savedPlan) => {
                if (savedPlan) {
                    const parsedPlan = JSON.parse(savedPlan) as Partial<ShoppingPlan>;
                    setPlan({
                        store: parsedPlan.store ?? "Carrefour",
                        shoppingDate: parsedPlan.shoppingDate ?? "",
                        // Les dates sauvegardées par les anciennes versions sont préservées.
                        shoppingDateManuallySelected:
                            parsedPlan.shoppingDateManuallySelected ??
                            Boolean(parsedPlan.shoppingDate),
                        items: parsedPlan.items ?? [],
                        plannedMeals: parsedPlan.plannedMeals ?? [],
                    });
                }
            })
            .catch(() => {
                // En cas d'erreur de stockage, conserver le plan en mémoire.
            })
            .finally(() => {
                hasLoaded.current = true;
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        if (!hasLoaded.current) return;
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(plan)).catch(() => {
            // L'application reste utilisable si le stockage local échoue.
        });
    }, [plan]);

    function addRecipeIngredients(
        recipeId: string,
        recipeIngredients: MealIngredient[],
        fridgeFoods: Food[]
    ): number {
        const missingItems = calculateMissingShoppingItems(recipeIngredients, fridgeFoods);

        setPlan((previous) => {
            return {
                ...previous,
                items: mergeShoppingItems(previous.items, missingItems, recipeId),
            };
        });

        return missingItems.length;
    }

    function addPlannedMeal(
        recipeId: string,
        recipeName: string,
        date: string,
        recipeIngredients: MealIngredient[]
    ) {
        const parsedDate = parseLocalDate(date);
        if (!parsedDate) return;

        const localDate = formatLocalDate(parsedDate);
        const plannedMealId = `${recipeId}::${localDate}`;
        const recipeItems = calculateMissingShoppingItems(recipeIngredients, []);
        const plannedMeal: PlannedMeal = {
            id: plannedMealId,
            recipeId,
            recipeName,
            date: localDate,
            ingredients: recipeIngredients,
        };

        setPlan((previous) => {
            if (previous.plannedMeals.some((meal) => meal.id === plannedMealId)) {
                return previous;
            }

            return {
                ...previous,
                items: mergeShoppingItems(
                    previous.items,
                    recipeItems,
                    recipeId,
                    plannedMealId
                ),
                plannedMeals: [...previous.plannedMeals, plannedMeal],
            };
        });
    }

    function removePlannedMeal(plannedMealId: string) {
        setPlan((previous) => ({
            ...previous,
            plannedMeals: previous.plannedMeals.filter(
                (meal) => meal.id !== plannedMealId
            ),
        }));
    }

    function setShoppingDate(shoppingDate: string, manuallySelected = true) {
        const localDate = shoppingDate ? parseLocalDateOrKeep(shoppingDate) : "";
        setPlan((previous) => ({
            ...previous,
            shoppingDate: localDate,
            shoppingDateManuallySelected: manuallySelected,
        }));
    }

    function togglePurchased(itemName: string) {
        setPlan((previous) => ({
            ...previous,
            items: previous.items.map((item) =>
                item.name === itemName ? { ...item, purchased: !item.purchased } : item
            ),
        }));
    }

    function removeItem(itemName: string) {
        setPlan((previous) => ({
            ...previous,
            items: previous.items.filter((item) => item.name !== itemName),
        }));
    }

    function clearPlan() {
        setPlan((previous) => ({ ...previous, items: [], plannedMeals: [] }));
    }

    return (
        <ShoppingContext.Provider
            value={{
                plan,
                loading,
                addRecipeIngredients,
                addPlannedMeal,
                removePlannedMeal,
                setShoppingDate,
                togglePurchased,
                removeItem,
                clearPlan,
            }}
        >
            {children}
        </ShoppingContext.Provider>
    );
}

function parseLocalDateOrKeep(value: string): string {
    const parsedDate = parseLocalDate(value);
    return parsedDate ? formatLocalDate(parsedDate) : value;
}

export function useShopping() {
    const context = useContext(ShoppingContext);
    if (!context) throw new Error("Missing ShoppingProvider");
    return context;
}
