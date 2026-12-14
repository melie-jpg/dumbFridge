import { useFridge } from "@/context/FridgeContext";
import { useShopping } from "@/context/ShoppingContext";
import { extractIngredients, getMealById, splitInstructions } from "@/services/recipeApi";
import { formatMetricMeasure } from "@/services/shoppingService";
import { MealDetail } from "@/types/Recipe";
import { formatLocalDate } from "@/utils/shoppingDate";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const formatDateLabel = (date: Date) =>
    date.toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
    });

function getPlanDateOptions(): { date: string; label: string }[] {
    const today = new Date();
    today.setHours(12, 0, 0, 0);

    return Array.from({ length: 7 }, (_, offset) => {
        const date = new Date(today);
        date.setDate(date.getDate() + offset);
        return {
            date: formatLocalDate(date),
            label: offset === 0 ? "Today" : formatDateLabel(date),
        };
    });
}

/**
 * Écran détail d'une recette :
 * Récupère l'id dans l'URL (/recipe/[id]), fetch les détails sur lookup.php?i=id
 * puis affiche uniquement cette recette (image, infos, ingrédients et étapes).
 */
export default function RecipeDetail() {
    // Récupère le paramètre dynamique "id" passé dans la route
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter(); // Sert à revenir à l'écran précédent
    const { plan, addRecipeIngredients, addPlannedMeal } = useShopping();
    const { foods } = useFridge();
    const [shoppingAdded, setShoppingAdded] = useState(false);
    const [selectedPlanDate, setSelectedPlanDate] = useState(() =>
        formatLocalDate(new Date())
    );

    // Contient les détails complets de la recette récupérée depuis l'API
    const [meal, setMeal] = useState<MealDetail | null>(null);
    // Indique si la requête API est en cours
    const [loading, setLoading] = useState<boolean>(true);
    // Message d'erreur si le fetch échoue ou si la recette n'existe pas
    const [error, setError] = useState<string | null>(null);

    /**
     * Charge les détails de la recette à chaque changement de "id".
     */
    useEffect(() => {
        // Variable pour ignorer la réponse si l'utilisateur quitte la page avant la fin du fetch
        let isMounted = true;

        const loadMeal = async () => {
            if (!id) {
                setError("Identifiant de recette manquant.");
                setLoading(false);
                return;
            }

            setLoading(true); // Active l'indicateur de chargement
            setError(null); // Réinitialise l'erreur précédente

            try {
                const data = await getMealById(id); // Fetch sur lookup.php?i=<id>
                if (!isMounted) return; // Stoppe si le composant est déjà démonté

                if (!data) {
                    setError("Recette introuvable."); // Cas où meals vaut null
                } else {
                    setMeal(data); // Enregistre la recette pour l'affichage
                }
            } catch {
                if (isMounted) {
                    setError("Erreur lors du chargement de la recette.");
                }
            } finally {
                if (isMounted) {
                    setLoading(false); // Coupe le chargement
                }
            }
        };

        loadMeal();

        // Fonction de nettoyage appelée au démontage du composant
        return () => {
            isMounted = false;
        };
    }, [id]);

    // Affiche un spinner pendant le chargement de la recette
    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#4F8A5B" />
                <Text style={styles.loadingText}>Chargement de la recette...</Text>
            </View>
        );
    }

    // Affiche un message d'erreur et un bouton retour si la recette est introuvable
    if (error || !meal) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.errorEmoji}>🤷</Text>
                <Text style={styles.errorText}>{error ?? "Recette introuvable"}</Text>
                <Pressable style={styles.backButton} onPress={() => router.back()}>
                    <Text style={styles.backButtonText}>← Retour</Text>
                </Pressable>
            </View>
        );
    }

    // Prépare la liste des ingrédients et la liste des étapes pour le rendu
    const ingredients = extractIngredients(meal);
    const steps = splitInstructions(meal.strInstructions);
    const planDateOptions = getPlanDateOptions();
    const alreadyPlanned = plan.plannedMeals.some(
        (plannedMeal) =>
            plannedMeal.recipeId === meal.idMeal &&
            plannedMeal.date === selectedPlanDate
    );

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Bouton pour revenir à la liste des recettes */}
            <Pressable style={styles.topBackButton} onPress={() => router.back()}>
                <Text style={styles.topBackText}>← Retour</Text>
            </Pressable>

            {/* Carte d'en-tête avec photo, titre, catégorie et origine */}
            <View style={styles.header}>
                <Image source={{ uri: meal.strMealThumb }} style={styles.heroImage} />
                <Text style={styles.title}>{meal.strMeal}</Text>
                <View style={styles.tagsRow}>
                    <View style={styles.tag}>
                        <Text style={styles.tagText}>{meal.strCategory}</Text>
                    </View>
                    <View style={styles.tag}>
                        <Text style={styles.tagText}>{meal.strArea}</Text>
                    </View>
                </View>
            </View>

            {/* Section Ingrédients */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Ingrédients ({ingredients.length})</Text>
                <View style={styles.card}>
                    {ingredients.map((item, index) => (
                        <View
                            key={`${item.name}-${index}`}
                            style={[styles.listItem, index < ingredients.length - 1 && styles.listItemBorder]}
                        >
                            <Text style={styles.bullet}>•</Text>
                            <Text style={styles.listText}>
                                {item.measure ? `${formatMetricMeasure(item.measure)} ` : ""}
                                {item.name}
                            </Text>
                        </View>
                    ))}
                </View>
                <Pressable
                    style={[styles.shoppingButton, shoppingAdded && styles.shoppingButtonAdded]}
                    onPress={() => {
                        addRecipeIngredients(meal.idMeal, ingredients, foods);
                        setShoppingAdded(true);
                    }}
                >
                    <Text style={styles.shoppingButtonText}>
                        {shoppingAdded
                            ? "Missing ingredients added ✓"
                            : "Add missing ingredients to shopping list"}
                    </Text>
                </Pressable>

                <View style={styles.planCard}>
                    <Text style={styles.planTitle}>Plan this meal</Text>
                    <Text style={styles.planDescription}>
                        Choose a day to add this recipe to your meal plan and shopping list.
                    </Text>
                    <View style={styles.planDateGrid}>
                        {planDateOptions.map((option) => {
                            const selected = selectedPlanDate === option.date;
                            return (
                                <Pressable
                                    key={option.date}
                                    style={[
                                        styles.planDateChip,
                                        selected && styles.planDateChipSelected,
                                    ]}
                                    onPress={() => setSelectedPlanDate(option.date)}
                                >
                                    <Text
                                        style={[
                                            styles.planDateText,
                                            selected && styles.planDateTextSelected,
                                        ]}
                                    >
                                        {option.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                    <Pressable
                        disabled={alreadyPlanned}
                        style={[
                            styles.shoppingButton,
                            alreadyPlanned && styles.shoppingButtonAdded,
                        ]}
                        onPress={() => {
                            addPlannedMeal(
                                meal.idMeal,
                                meal.strMeal,
                                selectedPlanDate,
                                ingredients
                            );
                            setShoppingAdded(true);
                        }}
                    >
                        <Text style={styles.shoppingButtonText}>
                            {alreadyPlanned ? "Already planned ✓" : "Plan meal"}
                        </Text>
                    </Pressable>
                </View>
            </View>

            {/* Section Étapes de préparation */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Préparation</Text>
                {steps.map((step, index) => (
                    <View key={index} style={styles.stepRow}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>{index + 1}</Text>
                        </View>
                        <Text style={styles.stepText}>{step}</Text>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}

// Styles de la page détail
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA",
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    topBackButton: {
        alignSelf: "flex-start",
        backgroundColor: "#E5E7EB",
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        marginBottom: 14,
    },
    topBackText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#1A1A2E",
    },
    header: {
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    heroImage: {
        width: "100%",
        height: 220,
        borderRadius: 12,
        backgroundColor: "#F3F4F6",
        marginBottom: 14,
    },
    title: {
        fontSize: 24,
        fontWeight: "800",
        color: "#1A1A2E",
        marginBottom: 10,
    },
    tagsRow: {
        flexDirection: "row",
        gap: 8,
    },
    tag: {
        backgroundColor: "#4F8A5B20",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    tagText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#4F8A5B",
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#1A1A2E",
        marginBottom: 12,
    },
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        paddingVertical: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    listItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    listItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    bullet: {
        fontSize: 18,
        color: "#4F8A5B",
        marginRight: 10,
        fontWeight: "700",
    },
    listText: {
        fontSize: 15,
        color: "#374151",
        flex: 1,
    },
    shoppingButton: {
        backgroundColor: "#31845B",
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 10,
        paddingVertical: 14,
    },
    shoppingButtonAdded: {
        backgroundColor: "#254B36",
    },
    shoppingButtonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "800",
    },
    planCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        padding: 14,
        marginTop: 16,
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    planTitle: {
        fontSize: 16,
        fontWeight: "800",
        color: "#254B36",
    },
    planDescription: {
        color: "#6B7280",
        fontSize: 13,
        lineHeight: 18,
        marginTop: 4,
        marginBottom: 10,
    },
    planDateGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    planDateChip: {
        backgroundColor: "#F9FAFB",
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    planDateChipSelected: {
        backgroundColor: "#31845B",
        borderColor: "#31845B",
    },
    planDateText: {
        color: "#4B5563",
        fontWeight: "700",
    },
    planDateTextSelected: {
        color: "#FFFFFF",
    },
    stepRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 14,
        marginBottom: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    stepNumber: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#4F8A5B",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12,
        flexShrink: 0,
    },
    stepNumberText: {
        color: "#fff",
        fontWeight: "700",
        fontSize: 15,
    },
    stepText: {
        fontSize: 15,
        color: "#374151",
        flex: 1,
        lineHeight: 22,
        paddingTop: 4,
    },
    centerContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F8F9FA",
        padding: 20,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 15,
        color: "#6B7280",
    },
    errorEmoji: {
        fontSize: 60,
        marginBottom: 16,
    },
    errorText: {
        fontSize: 18,
        fontWeight: "700",
        color: "#374151",
        textAlign: "center",
        marginBottom: 24,
    },
    backButton: {
        backgroundColor: "#4F8A5B",
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
    },
    backButtonText: {
        color: "#fff",
        fontWeight: "700",
        fontSize: 16,
    },
});
