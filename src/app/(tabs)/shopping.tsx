import { useShopping } from "@/context/ShoppingContext";
import { usePreferences } from "@/context/PreferencesContext";
import { computeSuggestedShoppingDate, formatLocalDate, parseLocalDate } from "@/utils/shoppingDate";
import {
    calculateMissingShoppingItems,
    canonicalIngredientName,
} from "@/services/shoppingService";
import { useFridge } from "@/context/FridgeContext";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const formatDateLabel = (date: Date) =>
    date.toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
    });

function getDateOptions(): { isoDate: string; label: string }[] {
    const options: { isoDate: string; label: string }[] = [];

    for (let dayOffset = 0; dayOffset <= 7; dayOffset += 1) {
        const date = new Date();
        date.setHours(12, 0, 0, 0);
        date.setDate(date.getDate() + dayOffset);
        options.push({
            isoDate: formatLocalDate(date),
            label: formatDateLabel(date),
        });
    }

    return options;
}

export default function ShoppingScreen() {
    const {
        plan,
        loading,
        setShoppingDate,
        togglePurchased,
        removeItem,
        clearPlan,
        removePlannedMeal,
    } = useShopping();
    const { preferences, loading: preferencesLoading } = usePreferences();
    const { foods } = useFridge();
    const fridgeIngredientNames = useMemo(
        () =>
            new Set(
                foods.map((food) =>
                    canonicalIngredientName(food.ingredient.strIngredient)
                )
            ),
        [foods]
    );
    const [dateOptions] = useState(getDateOptions);
    const [customDate, setCustomDate] = useState("");
    const plannedMeals = useMemo(
        () =>
            [...plan.plannedMeals]
                .filter((meal) => {
                    const date = parseLocalDate(meal.date);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    return date !== null && date.getTime() >= today.getTime();
                })
                .sort((a, b) => a.date.localeCompare(b.date)),
        [plan.plannedMeals]
    );
    const shoppingItems = useMemo(
        () =>
            plan.items.filter(
                (item) =>
                    !fridgeIngredientNames.has(canonicalIngredientName(item.name))
            ),
        [fridgeIngredientNames, plan.items]
    );
    const { remainingTotal, remainingCount } = useMemo(() => {
        const remainingItems = shoppingItems.filter((item) => !item.purchased);
        const pricesByIngredient = new Map<string, number>();
        const remainingIngredients = new Set<string>();

        for (const item of remainingItems) {
            const ingredientName = canonicalIngredientName(item.name);
            remainingIngredients.add(ingredientName);
            if (!pricesByIngredient.has(ingredientName)) {
                pricesByIngredient.set(ingredientName, item.estimatedPrice);
            }
        }

        return {
            remainingTotal: Array.from(pricesByIngredient.values()).reduce(
                (sum, price) => sum + price,
                0
            ),
            remainingCount: remainingIngredients.size,
        };
    }, [shoppingItems]);
    const plannedMealsForSuggestion = useMemo(
        () =>
            plannedMeals.map((meal) => ({
                date: meal.date,
                missingIngredients: calculateMissingShoppingItems(
                    meal.ingredients,
                    foods
                ).map((item) => canonicalIngredientName(item.name)),
            })),
        [plannedMeals, foods]
    );
    const suggestion = useMemo(
        () =>
            computeSuggestedShoppingDate({
                items: shoppingItems
                    .filter((item) => !item.purchased)
                    .map((item) => ({ name: canonicalIngredientName(item.name) })),
                plannedMeals: plannedMealsForSuggestion,
                shoppingIntervalDays: preferences.shoppingIntervalDays,
            }),
        [shoppingItems, plannedMealsForSuggestion, preferences.shoppingIntervalDays]
    );
    const suggestedDate = suggestion.date ? formatLocalDate(suggestion.date) : null;

    useEffect(() => {
        if (loading || preferencesLoading || plan.shoppingDateManuallySelected) return;

        const nextDate = suggestedDate ?? "";
        if (plan.shoppingDate !== nextDate) {
            setShoppingDate(nextDate, false);
        }
    }, [
        loading,
        preferencesLoading,
        plan.shoppingDate,
        plan.shoppingDateManuallySelected,
        setShoppingDate,
        suggestedDate,
    ]);

    const applyCustomDate = () => {
        if (parseLocalDate(customDate)) {
            setShoppingDate(customDate, true);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <FlatList
                data={shoppingItems}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.content}
                ListHeaderComponent={
                    <View>
                        <View style={styles.header}>
                            <View>
                                <Text style={styles.title}>Shopping List</Text>
                                <Text style={styles.storeText}>
                                    Estimated prices at {plan.store}
                                </Text>
                            </View>
                            {(plan.items.length > 0 || plan.plannedMeals.length > 0) && (
                                <Pressable style={styles.clearButton} onPress={clearPlan}>
                                    <Text style={styles.clearText}>Clear plan</Text>
                                </Pressable>
                            )}
                        </View>

                        <View style={styles.summaryCard}>
                            <View>
                                <Text style={styles.summaryLabel}>Estimated remaining total</Text>
                                <Text style={styles.summaryValue}>{remainingTotal.toFixed(2)} €</Text>
                            </View>
                            <View style={styles.summaryDivider} />
                            <View>
                                <Text style={styles.summaryLabel}>To buy</Text>
                                <Text style={styles.summaryValue}>{remainingCount}</Text>
                            </View>
                        </View>
                        <Text style={styles.priceDisclaimer}>
                            Prices are estimates based on {plan.store} and may vary by store.
                        </Text>

                        <Text style={styles.sectionTitle}>When to shop</Text>
                        <View style={styles.suggestionCard}>
                            <Text style={styles.suggestionTitle}>
                                Suggested date:{" "}
                                {suggestion.date
                                    ? formatDateLabel(suggestion.date)
                                    : "Not available"}
                            </Text>
                            <Text style={styles.suggestionReason}>{suggestion.reason}</Text>
                            {suggestedDate && (
                                <Pressable
                                    style={styles.suggestionButton}
                                    onPress={() => setShoppingDate(suggestedDate, false)}
                                >
                                    <Text style={styles.suggestionButtonText}>
                                        Use suggested date
                                    </Text>
                                </Pressable>
                            )}
                        </View>
                        <Text style={styles.sectionTitle}>Planned meals</Text>
                        {plannedMeals.length > 0 ? (
                            <>
                                {plannedMeals.map((meal) => {
                                    const mealDate = parseLocalDate(meal.date);
                                    return (
                                        <View key={meal.id} style={styles.plannedMealRow}>
                                            <View style={styles.plannedMealInfo}>
                                                <Text style={styles.plannedMealName}>
                                                    {meal.recipeName}
                                                </Text>
                                                <Text style={styles.plannedMealDate}>
                                                    {mealDate
                                                        ? formatDateLabel(mealDate)
                                                        : meal.date}
                                                </Text>
                                            </View>
                                            <Pressable
                                                style={styles.removeMealButton}
                                                onPress={() => removePlannedMeal(meal.id)}
                                                accessibilityLabel={`Remove ${meal.recipeName} from meal plan`}
                                            >
                                                <Text style={styles.removeMealText}>Remove</Text>
                                            </Pressable>
                                        </View>
                                    );
                                })}
                                <Text style={styles.plannedMealNote}>
                                    Removing a meal keeps its ingredients on your shopping list.
                                </Text>
                            </>
                        ) : (
                            <Text style={styles.plannedMealNote}>
                                Plan a recipe from its detail page to see it here.
                            </Text>
                        )}
                        <View style={styles.dateGrid}>
                            {dateOptions.map((option) => {
                                const selected = plan.shoppingDate === option.isoDate;
                                return (
                                    <Pressable
                                        key={option.isoDate}
                                        style={[styles.dateChip, selected && styles.dateChipSelected]}
                                        onPress={() => {
                                            setCustomDate(option.isoDate);
                                            setShoppingDate(option.isoDate, true);
                                        }}
                                    >
                                        <Text
                                            style={[
                                                styles.dateChipText,
                                                selected && styles.dateChipTextSelected,
                                            ]}
                                        >
                                            {option.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <View style={styles.customDateRow}>
                            <TextInput
                                value={customDate}
                                onChangeText={setCustomDate}
                                placeholder={`${plan.shoppingDate} (YYYY-MM-DD)`}
                                placeholderTextColor="#9CA3AF"
                                style={styles.dateInput}
                                keyboardType="numbers-and-punctuation"
                            />
                            <Pressable style={styles.dateButton} onPress={applyCustomDate}>
                                <Text style={styles.dateButtonText}>Apply</Text>
                            </Pressable>
                        </View>

                        <Text style={styles.sectionTitle}>Items to buy</Text>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyEmoji}>🛒</Text>
                        <Text style={styles.emptyTitle}>
                            {loading ? "Loading..." : "Your shopping list is empty"}
                        </Text>
                        <Text style={styles.emptyText}>
                            Add missing ingredients from a recipe.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <View style={[styles.itemCard, item.purchased && styles.itemCardPurchased]}>
                        <Pressable
                            style={[styles.checkBox, item.purchased && styles.checkBoxSelected]}
                            onPress={() => togglePurchased(item.id)}
                        >
                            {item.purchased && <Text style={styles.checkMark}>✓</Text>}
                        </Pressable>

                        <View style={styles.itemContent}>
                            <Text
                                style={[styles.itemName, item.purchased && styles.itemNamePurchased]}
                            >
                                {item.name}
                            </Text>
                            {item.displayQty ? (
                                <Text style={styles.itemMeasure}>{item.displayQty}</Text>
                            ) : null}
                            {item.notes.length > 0 ? (
                                <Text style={styles.itemNotes}>
                                    {item.notes.join(", ")}
                                </Text>
                            ) : null}
                        </View>

                        <Text style={styles.itemPrice}>{item.estimatedPrice.toFixed(2)} €</Text>
                        <Pressable
                            style={styles.removeButton}
                            onPress={() => removeItem(item.id)}
                        >
                            <Text style={styles.removeText}>×</Text>
                        </Pressable>
                    </View>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F5F5F5" },
    content: { padding: 16, paddingBottom: 110 },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
    title: { fontSize: 28, fontWeight: "800", color: "#222222" },
    storeText: { color: "#31845B", fontWeight: "700", marginTop: 2 },
    clearButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: "#FDECEC" },
    clearText: { color: "#B91C1C", fontWeight: "700" },
    summaryCard: { flexDirection: "row", backgroundColor: "#254B36", borderRadius: 18, padding: 18, alignItems: "center", marginBottom: 20 },
    summaryLabel: { color: "#C9DDCE", fontSize: 13 },
    summaryValue: { color: "#FFFFFF", fontSize: 24, fontWeight: "800", marginTop: 4 },
    summaryDivider: { width: 1, height: 44, backgroundColor: "#6A8875", marginHorizontal: 22 },
    priceDisclaimer: { color: "#78877C", fontSize: 12, marginTop: -12, marginBottom: 20 },
    sectionTitle: { fontSize: 18, fontWeight: "800", color: "#1A1A2E", marginBottom: 10 },
    suggestionCard: { backgroundColor: "#E8F2E9", borderRadius: 14, padding: 14, marginBottom: 14 },
    suggestionTitle: { color: "#254B36", fontSize: 16, fontWeight: "800" },
    suggestionReason: { color: "#607663", fontSize: 13, lineHeight: 18, marginTop: 4 },
    suggestionButton: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, marginTop: 10 },
    suggestionButtonText: { color: "#31845B", fontWeight: "800" },
    plannedMealRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 12, padding: 12, marginBottom: 8 },
    plannedMealInfo: { flex: 1 },
    plannedMealName: { color: "#222222", fontSize: 15, fontWeight: "700" },
    plannedMealDate: { color: "#6B7280", fontSize: 13, marginTop: 3 },
    removeMealButton: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, backgroundColor: "#FDECEC" },
    removeMealText: { color: "#B91C1C", fontWeight: "700", fontSize: 13 },
    plannedMealNote: { color: "#78877C", fontSize: 12, marginBottom: 12 },
    dateGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
    dateChip: { backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", paddingHorizontal: 10, paddingVertical: 9 },
    dateChipSelected: { backgroundColor: "#31845B", borderColor: "#31845B" },
    dateChipText: { color: "#4B5563", fontWeight: "700", textTransform: "capitalize" },
    dateChipTextSelected: { color: "#FFFFFF" },
    customDateRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
    dateInput: { flex: 1, height: 44, backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", paddingHorizontal: 12, color: "#222222" },
    dateButton: { height: 44, justifyContent: "center", backgroundColor: "#31845B", borderRadius: 12, paddingHorizontal: 16 },
    dateButtonText: { color: "#FFFFFF", fontWeight: "800" },
    itemCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 14, padding: 12, marginBottom: 8 },
    itemCardPurchased: { opacity: 0.55 },
    checkBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: "#31845B", alignItems: "center", justifyContent: "center", marginRight: 10 },
    checkBoxSelected: { backgroundColor: "#31845B" },
    checkMark: { color: "#FFFFFF", fontWeight: "900" },
    itemContent: { flex: 1 },
    itemName: { fontSize: 16, fontWeight: "700", color: "#222222" },
    itemNamePurchased: { textDecorationLine: "line-through" },
    itemMeasure: { color: "#777777", marginTop: 2 },
    itemNotes: { color: "#8A8A8A", fontSize: 12, marginTop: 2, fontStyle: "italic" },
    itemPrice: { color: "#31845B", fontWeight: "800", marginHorizontal: 8 },
    removeButton: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
    removeText: { fontSize: 24, color: "#9CA3AF" },
    empty: { alignItems: "center", paddingVertical: 40 },
    emptyEmoji: { fontSize: 44, marginBottom: 10 },
    emptyTitle: { fontSize: 20, fontWeight: "800", color: "#222222" },
    emptyText: { color: "#777777", textAlign: "center", marginTop: 6 },
});
