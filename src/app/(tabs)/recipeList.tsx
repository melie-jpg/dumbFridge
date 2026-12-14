import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { RecipeListCard } from "@/components/recipe/RecipeListCard";
import { getCategories, getMealsByCategory } from "@/services/recipeApi";
import { MealCategory, MealSummary } from "@/types/Recipe";

/**
 * Écran principal des recettes :
 * 1) Affiche d'abord les catégories récupérées sur TheMealDB.
 * 2) Au clic sur une catégorie, affiche les recettes associées.
 * 3) Au clic sur une recette, ouvre la page détail /recipe/[id].
 */
export default function RecipeList() {
    const router = useRouter(); // Hook Expo Router pour naviguer vers la page détail

    // Liste des catégories chargées au démarrage
    const [categories, setCategories] = useState<MealCategory[]>([]);
    // Nom de la catégorie actuellement sélectionnée (null = on affiche les catégories)
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    // Liste des recettes de la catégorie sélectionnée
    const [meals, setMeals] = useState<MealSummary[]>([]);
    // Indique qu'un appel réseau est en cours
    const [loading, setLoading] = useState<boolean>(true);
    // Message d'erreur éventuel en cas d'échec réseau
    const [error, setError] = useState<string | null>(null);

    // Charge les catégories au montage sans déclencher de mise à jour synchrone.
    useEffect(() => {
        let cancelled = false;

        async function loadInitialCategories() {
            await Promise.resolve();
            if (cancelled) return;

            try {
                const data = await getCategories();
                if (!cancelled) setCategories(data);
            } catch {
                if (!cancelled) {
                    setError("Impossible de charger les catégories.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        void loadInitialCategories();
        return () => {
            cancelled = true;
        };
    }, []);

    /**
     * Charge les recettes d'une catégorie lorsque l'utilisateur clique dessus.
     */
    const handleSelectCategory = async (categoryName: string) => {
        setSelectedCategory(categoryName); // Passe en mode "liste des recettes"
        setLoading(true); // Active le chargement pendant le fetch
        setError(null); // Efface toute erreur précédente
        try {
            const data = await getMealsByCategory(categoryName); // Fetch sur filter.php?c=...
            setMeals(data); // Stocke les recettes de la catégorie
        } catch {
            setError(`Impossible de charger les recettes pour ${categoryName}.`);
        } finally {
            setLoading(false); // Coupe le chargement
        }
    };

    /**
     * Revient à la liste des catégories en réinitialisant la sélection.
     */
    const handleBackToCategories = () => {
        setSelectedCategory(null); // Repasse en mode "catégories"
        setMeals([]); // Vide la liste des recettes précédentes
        setError(null); // Nettoie l'erreur éventuelle
    };

    const handleRetry = async () => {
        if (selectedCategory) {
            await handleSelectCategory(selectedCategory);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            setCategories(await getCategories());
        } catch {
            setError("Impossible de charger les catégories.");
        } finally {
            setLoading(false);
        }
    };

    /**
     * Ouvre l'écran détail [id].tsx pour la recette sélectionnée.
     */
    const handleOpenRecipe = (mealId: string) => {
        // Utilise le format typé d'Expo Router pour cibler directement la route dynamique /recipe/[id]
        router.push({ pathname: "/recipe/[id]", params: { id: mealId } });
    };

    // Affichage pendant le chargement d'une requête API
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4F8A5B" />
                <Text style={styles.infoText}>Chargement...</Text>
            </View>
        );
    }

    // Affichage en cas d'erreur réseau avec bouton pour réessayer
    if (error) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable
                    style={styles.retryButton}
                    onPress={handleRetry}
                >
                    <Text style={styles.retryButtonText}>Réessayer</Text>
                </Pressable>
            </View>
        );
    }

    // Si une catégorie est sélectionnée, on affiche ses recettes
    if (selectedCategory) {
        return (
            <View style={styles.container}>
                <FlatList
                    data={meals} // Source de données : recettes de la catégorie
                    keyExtractor={(item) => item.idMeal} // Clé unique basée sur idMeal
                    contentContainerStyle={styles.list}
                    ListHeaderComponent={
                        // En-tête avec bouton retour et compteur de recettes
                        <View style={styles.headerRow}>
                            <Pressable style={styles.backButton} onPress={handleBackToCategories}>
                                <Text style={styles.backButtonText}>← Catégories</Text>
                            </Pressable>
                            <Text style={styles.subtitle}>
                                {selectedCategory} ({meals.length})
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        // Chaque recette ouvre la page [id].tsx au clic
                        <RecipeListCard
                            title={item.strMeal}
                            imageUrl={item.strMealThumb}
                            onPress={() => handleOpenRecipe(item.idMeal)}
                        />
                    )}
                />
            </View>
        );
    }

    // Par défaut (aucune catégorie sélectionnée), on affiche la liste des catégories
    return (
        <View style={styles.container}>
            <FlatList
                data={categories} // Source de données : catégories TheMealDB
                keyExtractor={(item) => item.idCategory} // Clé unique basée sur idCategory
                contentContainerStyle={styles.list}
                ListHeaderComponent={
                    <Text style={styles.subtitle}>
                        {categories.length} catégories disponibles
                    </Text>
                }
                renderItem={({ item }) => (
                    // Chaque catégorie déclenche le fetch de ses recettes au clic
                    <RecipeListCard
                        title={item.strCategory}
                        imageUrl={item.strCategoryThumb}
                        subtitle={item.strCategoryDescription}
                        onPress={() => handleSelectCategory(item.strCategory)}
                    />
                )}
            />
        </View>
    );
}

// Styles de l'écran recipeList
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA",
    },
    list: {
        padding: 16,
        paddingBottom: 40,
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F8F9FA",
        padding: 20,
    },
    infoText: {
        marginTop: 12,
        fontSize: 15,
        color: "#6B7280",
    },
    errorText: {
        fontSize: 16,
        color: "#B91C1C",
        textAlign: "center",
        marginBottom: 16,
        fontWeight: "600",
    },
    retryButton: {
        backgroundColor: "#4F8A5B",
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
    },
    retryButtonText: {
        color: "#fff",
        fontWeight: "700",
        fontSize: 15,
    },
    headerRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
    },
    backButton: {
        backgroundColor: "#E5E7EB",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    backButtonText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#1A1A2E",
    },
    subtitle: {
        fontSize: 14,
        color: "#6B7280",
        marginBottom: 12,
        fontWeight: "600",
    },
});
