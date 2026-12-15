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
    estimateCarrefourPrice,
} from "@/services/shoppingService";
import {
    aggregateShoppingList,
    createShoppingLineId,
    formatQuantity,
    mergeShoppingNotes,
} from "@/services/shoppingMeasureService";
import type { Food } from "@/types/Food";
import type { MealIngredient } from "@/types/Recipe";
import type {
    PlannedMeal,
    ShoppingItem,
    ShoppingMeasureUnit,
    ShoppingPlan,
} from "@/types/Shopping";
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
    const itemsById = new Map<string, ShoppingItem>();
    const originalItemsByIngredient = new Map<string, ShoppingItem[]>();

    for (const item of currentItems) {
        const ingredientKey = canonicalIngredientName(item.name);
        const ingredientItems = originalItemsByIngredient.get(ingredientKey) ?? [];
        ingredientItems.push(item);
        originalItemsByIngredient.set(ingredientKey, ingredientItems);

        const existing = itemsById.get(item.id);
        if (!existing) {
            itemsById.set(item.id, item);
            continue;
        }
        itemsById.set(item.id, combineShoppingItems(existing, item, false));
    }

    for (const item of incomingItems) {
        const matchingRows = Array.from(itemsById.values()).filter(
            (row) => canonicalIngredientName(row.name) === canonicalIngredientName(item.name)
        );
        const originalMatchingRows =
            originalItemsByIngredient.get(canonicalIngredientName(item.name)) ?? [];
        const isNoteOnly = isGeneralNoteOnly(item);
        const alreadyAddedForIngredient = originalMatchingRows.some((row) =>
            wasAlreadyAdded(row, recipeId, plannedMealId)
        );

        if (isNoteOnly && matchingRows.length > 0) {
            for (const existing of matchingRows) {
                if (wasAlreadyAdded(existing, recipeId, plannedMealId)) continue;
                const noteRow = {
                    ...item,
                    id: existing.id,
                    quantity: null,
                    unit: existing.unit,
                    unitLabel: existing.unitLabel,
                    displayQty: existing.displayQty,
                };
                const updated = addShoppingSources(
                    combineShoppingItems(existing, noteRow, true),
                    recipeId,
                    plannedMealId
                );
                itemsById.set(existing.id, updated);
            }
            continue;
        }

        if (alreadyAddedForIngredient) continue;
        if (plannedMealId) {
            const manualRows = originalMatchingRows.filter(
                (row) =>
                    row.sourceRecipeIds?.includes(recipeId) &&
                    !row.plannedMealIds?.some((id) => id.startsWith(`${recipeId}::`))
            );
            if (manualRows.length > 0) {
                for (const row of manualRows) {
                    itemsById.set(
                        row.id,
                        addShoppingSources(row, recipeId, plannedMealId)
                    );
                }
                continue;
            }
        }

        const noteOnlyRow = matchingRows.find(isGeneralNoteOnly);
        const incomingWithNotes = noteOnlyRow
            ? {
                  ...item,
                  notes: mergeShoppingNotes(item.notes, noteOnlyRow.notes),
                  sourceRecipeIds: Array.from(
                      new Set([
                          ...(item.sourceRecipeIds ?? []),
                          ...(noteOnlyRow.sourceRecipeIds ?? []),
                      ])
                  ),
                  plannedMealIds: Array.from(
                      new Set([
                          ...(item.plannedMealIds ?? []),
                          ...(noteOnlyRow.plannedMealIds ?? []),
                      ])
                  ),
              }
            : item;
        if (noteOnlyRow) itemsById.delete(noteOnlyRow.id);

        const existing = itemsById.get(item.id);
        if (plannedMealId) {
            if (existing && wasAlreadyAdded(existing, recipeId, plannedMealId)) continue;
            if (!existing) {
                itemsById.set(
                    item.id,
                    addShoppingSources(incomingWithNotes, recipeId, plannedMealId)
                );
                continue;
            }

            const recipeAlreadyAddedManually =
                existing.sourceRecipeIds?.includes(recipeId) ?? false;
            const recipeAlreadyPlanned =
                existing.plannedMealIds?.some((id) => id.startsWith(`${recipeId}::`)) ??
                false;
            const reuseManualQuantity =
                recipeAlreadyAddedManually && !recipeAlreadyPlanned;
            const merged = reuseManualQuantity
                ? {
                      ...existing,
                      notes: mergeShoppingNotes(existing.notes, item.notes),
                  }
                : combineShoppingItems(existing, incomingWithNotes, true);
            itemsById.set(
                item.id,
                addShoppingSources(merged, recipeId, plannedMealId)
            );
            continue;
        }

        if (existing && wasAlreadyAdded(existing, recipeId)) continue;
        if (existing) {
            itemsById.set(
                item.id,
                addShoppingSources(
                    combineShoppingItems(existing, incomingWithNotes, true),
                    recipeId
                )
            );
        } else {
            itemsById.set(item.id, addShoppingSources(incomingWithNotes, recipeId));
        }
    }

    return normalizeMixedVolumeItems(Array.from(itemsById.values())).sort(
        (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
    );
}

function normalizeMixedVolumeItems(items: ShoppingItem[]): ShoppingItem[] {
    const itemsByIngredient = new Map<string, ShoppingItem[]>();
    for (const item of items) {
        const key = canonicalIngredientName(item.name);
        const ingredientItems = itemsByIngredient.get(key) ?? [];
        ingredientItems.push(item);
        itemsByIngredient.set(key, ingredientItems);
    }

    const normalized: ShoppingItem[] = [];
    for (const [ingredientName, ingredientItems] of itemsByIngredient) {
        const volumeItems = ingredientItems.filter(
            (item) =>
                item.quantity !== null &&
                (item.unit === "ml" ||
                    item.unit === "cup" ||
                    item.unit === "tbsp" ||
                    item.unit === "tsp")
        );
        const volumeUnits = new Set(volumeItems.map((item) => item.unit));
        if (volumeUnits.size < 2) {
            normalized.push(...ingredientItems);
            continue;
        }

        const milliliters = volumeItems.reduce((total, item) => {
            const factor =
                item.unit === "cup"
                    ? 240
                    : item.unit === "tbsp"
                      ? 15
                      : item.unit === "tsp"
                        ? 5
                        : 1;
            return total + (item.quantity ?? 0) * factor;
        }, 0);
        const firstItem = volumeItems[0];
        normalized.push(
            ...ingredientItems.filter((item) => !volumeItems.includes(item)),
            {
                ...firstItem,
                id: createShoppingLineId(ingredientName, "ml"),
                quantity: milliliters,
                unit: "ml",
                unitLabel: undefined,
                unconvertedKey: undefined,
                displayQty: formatQuantity(milliliters, "ml", ingredientName),
                notes: mergeShoppingNotes(
                    [],
                    volumeItems.flatMap((item) => item.notes)
                ),
                purchased: volumeItems.every((item) => item.purchased),
                sourceRecipeIds: Array.from(
                    new Set(volumeItems.flatMap((item) => item.sourceRecipeIds ?? []))
                ),
                plannedMealIds: Array.from(
                    new Set(volumeItems.flatMap((item) => item.plannedMealIds ?? []))
                ),
            }
        );
    }

    return normalized;
}

function wasAlreadyAdded(
    item: ShoppingItem,
    recipeId: string,
    plannedMealId?: string
): boolean {
    if (plannedMealId) {
        return (
            item.plannedMealIds?.includes(plannedMealId) ??
            false
        );
    }
    return (
        (item.sourceRecipeIds?.includes(recipeId) ?? false) ||
        (item.plannedMealIds?.some((id) => id.startsWith(`${recipeId}::`)) ?? false)
    );
}

function isGeneralNoteOnly(item: ShoppingItem): boolean {
    return (
        item.quantity === null &&
        item.unit === null &&
        item.id === createShoppingLineId(item.name, null)
    );
}

function addShoppingSources(
    item: ShoppingItem,
    recipeId: string,
    plannedMealId?: string
): ShoppingItem {
    return {
        ...item,
        sourceRecipeIds: plannedMealId
            ? item.sourceRecipeIds ?? []
            : Array.from(new Set([...(item.sourceRecipeIds ?? []), recipeId])),
        plannedMealIds: plannedMealId
            ? Array.from(new Set([...(item.plannedMealIds ?? []), plannedMealId]))
            : item.plannedMealIds ?? [],
    };
}

function combineShoppingItems(
    existing: ShoppingItem,
    incoming: ShoppingItem,
    resetPurchased: boolean
): ShoppingItem {
    const quantity =
        existing.quantity === null
            ? incoming.quantity
            : incoming.quantity === null
              ? existing.quantity
              : existing.quantity + incoming.quantity;
    const unit = existing.unit ?? incoming.unit;
    const unitLabel = existing.unitLabel ?? incoming.unitLabel;

    return {
        ...existing,
        quantity,
        unit,
        unitLabel,
        displayQty:
            quantity !== null && unit
                ? formatQuantity(quantity, unit, existing.name, unitLabel)
                : "",
        notes: mergeShoppingNotes(existing.notes, incoming.notes),
        purchased: resetPurchased
            ? false
            : existing.purchased && incoming.purchased,
        sourceRecipeIds: Array.from(
            new Set([
                ...(existing.sourceRecipeIds ?? []),
                ...(incoming.sourceRecipeIds ?? []),
            ])
        ),
        plannedMealIds: Array.from(
            new Set([
                ...(existing.plannedMealIds ?? []),
                ...(incoming.plannedMealIds ?? []),
            ])
        ),
    };
}

function migrateShoppingItems(savedItems: unknown): ShoppingItem[] {
    if (!Array.isArray(savedItems)) return [];

    const migrated: ShoppingItem[] = [];
    for (const savedItem of savedItems) {
        if (!savedItem || typeof savedItem !== "object") continue;
        const record = savedItem as Record<string, unknown>;
        if (typeof record.name !== "string" || !record.name.trim()) continue;

        const hasNormalizedMeasure =
            (record.unit === "g" ||
                record.unit === "ml" ||
                record.unit === "piece" ||
                record.unit === "cup" ||
                record.unit === "tbsp" ||
                record.unit === "tsp" ||
                record.unit === null) &&
            (typeof record.quantity === "number" || record.quantity === null);

        const lines = hasNormalizedMeasure
            ? [
                  {
                      id: createShoppingLineId(
                          record.name,
                          record.unit as ShoppingMeasureUnit | null,
                          typeof record.unitLabel === "string"
                              ? record.unitLabel
                              : undefined,
                          typeof record.unconvertedKey === "string"
                              ? record.unconvertedKey
                              : undefined
                      ),
                      name: record.name,
                      quantity: record.quantity as number | null,
                      unit: record.unit as ShoppingMeasureUnit | null,
                      unitLabel:
                          typeof record.unitLabel === "string"
                              ? record.unitLabel
                              : undefined,
                      unconvertedKey:
                          typeof record.unconvertedKey === "string"
                              ? record.unconvertedKey
                              : undefined,
                      displayQty:
                          typeof record.displayQty === "string"
                              ? record.displayQty
                              : "",
                      notes: Array.isArray(record.notes)
                          ? record.notes.filter(
                                (note): note is string => typeof note === "string"
                            )
                          : [],
                  },
              ]
            : aggregateShoppingList([
                  {
                      name: record.name,
                      measure:
                          typeof record.measure === "string"
                              ? record.measure
                              : typeof record.displayQty === "string"
                                ? record.displayQty
                                : "",
                  },
              ]);

        for (const line of lines) {
            migrated.push({
                ...line,
                estimatedPrice:
                    typeof record.estimatedPrice === "number"
                        ? record.estimatedPrice
                        : estimateCarrefourPrice(record.name),
                purchased: record.purchased === true,
                sourceRecipeIds: Array.isArray(record.sourceRecipeIds)
                    ? record.sourceRecipeIds.filter(
                          (id): id is string => typeof id === "string"
                      )
                    : [],
                plannedMealIds: Array.isArray(record.plannedMealIds)
                    ? record.plannedMealIds.filter(
                          (id): id is string => typeof id === "string"
                      )
                    : [],
            });
        }
    }

    const byId = new Map<string, ShoppingItem>();
    for (const item of migrated) {
        const existing = byId.get(item.id);
        byId.set(
            item.id,
            existing ? combineShoppingItems(existing, item, false) : item
        );
    }
    return Array.from(byId.values());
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
                        items: migrateShoppingItems(parsedPlan.items),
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

    function togglePurchased(itemId: string) {
        setPlan((previous) => ({
            ...previous,
            items: previous.items.map((item) =>
                item.id === itemId ? { ...item, purchased: !item.purchased } : item
            ),
        }));
    }

    function removeItem(itemId: string) {
        setPlan((previous) => ({
            ...previous,
            items: previous.items.filter((item) => item.id !== itemId),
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
