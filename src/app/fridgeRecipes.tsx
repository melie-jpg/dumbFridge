import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { RecipeListCard } from "@/components/recipe/RecipeListCard";
import { useFridge } from "@/context/FridgeContext";
import { getMealsByFridgeIngredients } from "@/services/recipeApi";
import { FridgeMealMatch } from "@/types/Recipe";

/**
 * Écran des recettes suggérées à partir du contenu du frigo :
 * - N'affiche aucune recette si le frigo est vide.
 * - Fetch filter.php?i=... pour chaque ingrédient du frigo.
 * - Trie les recettes du plus grand nombre d'ingrédients possédés au plus petit.
 */
export default function FridgeRecipes() {
    const router = useRouter(); // Hook Expo Router pour naviguer vers le détail ou le frigo
    const { foods } = useFridge(); // Récupère la liste des aliments présents dans le frigo

    // Liste des recettes triées par nombre d'ingrédients du frigo correspondants
    const [meals, setMeals] = useState<FridgeMealMatch[]>([]);
    // Indique qu'une recherche est en cours auprès de l'API
    const [loading, setLoading] = useState<boolean>(false);
    // Message d'erreur éventuel si l'API échoue
    const [error, setError] = useState<string | null>(null);

    /**
     * Lance la recherche de recettes à partir des ingrédients actuels du frigo.
     */
    const loadMatchingRecipes = useCallback(async () => {
        // Si le frigo est vide, on vide les recettes sans appeler l'API
        if (foods.length === 0) {
            setMeals([]);
            setLoading(false);
            setError(null);
            return;
        }

        setLoading(true); // Active l'indicateur de chargement
        setError(null); // Réinitialise une éventuelle erreur précédente

        try {
            // Extrait uniquement les noms d'ingrédients attendus par TheMealDB
            const ingredientNames = foods.map((food) => food.ingredient.strIngredient);
            // Fetch ingrédient par ingrédient puis trie par nombre de correspondances
            const sortedMeals = await getMealsByFridgeIngredients(ingredientNames);
            setMeals(sortedMeals); // Enregistre les recettes triées
        } catch {
            setError("Impossible de rechercher des recettes pour votre frigo.");
        } finally {
            setLoading(false); // Coupe le chargement dans tous les cas
        }
    }, [foods]);

    // Relance la recherche à l'ouverture de l'écran et si le contenu du frigo change
    useEffect(() => {
        loadMatchingRecipes();
    }, [loadMatchingRecipes]);

    /**
     * Ouvre la page détail /recipe/[id] pour la recette sélectionnée.
     */
    const handleOpenRecipe = (mealId: string) => {
        router.push({ pathname: "/recipe/[id]", params: { id: mealId } });
    };

    // Cas 1 : Le frigo est vide -> aucune recette affichée
    if (foods.length === 0) {
        return (
            <View style={styles.center}>
                <Text style={styles.emptyEmoji}>🧊</Text>
                <Text style={styles.emptyTitle}>Aucune recette à afficher</Text>
                <Text style={styles.emptyText}>
                    Votre frigo est vide. Ajoutez des ingrédients pour trouver des recettes.
                </Text>
                <Pressable style={styles.actionButton} onPress={() => router.push("/fridge")}>
                    <Text style={styles.actionButtonText}>Remplir mon frigo</Text>
                </Pressable>
            </View>
        );
    }

    // Cas 2 : Chargement en cours
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4F8A5B" />
                <Text style={styles.infoText}>Recherche de recettes avec vos ingrédients...</Text>
            </View>
        );
    }

    // Cas 3 : Erreur réseau avec bouton pour réessayer
    if (error) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable style={styles.actionButton} onPress={loadMatchingRecipes}>
                    <Text style={styles.actionButtonText}>Réessayer</Text>
                </Pressable>
            </View>
        );
    }

    // Cas 4 : Des ingrédients sont présents mais aucune recette ne correspond
    if (meals.length === 0) {
        return (
            <View style={styles.center}>
                <Text style={styles.emptyEmoji}>🍽️</Text>
                <Text style={styles.emptyTitle}>Aucune recette trouvée</Text>
                <Text style={styles.emptyText}>
                    Aucune recette ne correspond aux ingrédients actuellement dans votre frigo.
                </Text>
            </View>
        );
    }

    // Cas nominal : Affiche les recettes triées de la plus pertinente à la moins pertinente
    return (
        <View style={styles.container}>
            <FlatList
                data={meals} // Recettes déjà triées par matchCount décroissant
                keyExtractor={(item) => item.idMeal} // Clé unique basée sur idMeal
                contentContainerStyle={styles.list}
                ListHeaderComponent={
                    <Text style={styles.subtitle}>
                        {meals.length} recette(s) trouvée(s) avec votre frigo
                    </Text>
                }
                renderItem={({ item }) => (
                    // Affiche la recette et la liste des ingrédients du frigo qu'elle utilise
                    <RecipeListCard
                        title={item.strMeal}
                        imageUrl={item.strMealThumb}
                        subtitle={`${item.matchCount} ingrédient(s) : ${item.matchedIngredients.join(", ")}`}
                        onPress={() => handleOpenRecipe(item.idMeal)}
                    />
                )}
            />
        </View>
    );
}

// Styles de l'écran fridgeRecipes
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F9FA",
    },
    list: {
        padding: 16,
        paddingBottom: 40,
    },
    subtitle: {
        fontSize: 14,
        color: "#6B7280",
        marginBottom: 14,
        fontWeight: "600",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F8F9FA",
        padding: 24,
    },
    emptyEmoji: {
        fontSize: 56,
        marginBottom: 14,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: "#1A1A2E",
        marginBottom: 8,
        textAlign: "center",
    },
    emptyText: {
        fontSize: 15,
        color: "#6B7280",
        textAlign: "center",
        marginBottom: 20,
        lineHeight: 22,
    },
    infoText: {
        marginTop: 12,
        fontSize: 15,
        color: "#6B7280",
        textAlign: "center",
    },
    errorText: {
        fontSize: 16,
        color: "#B91C1C",
        textAlign: "center",
        marginBottom: 16,
        fontWeight: "600",
    },
    actionButton: {
        backgroundColor: "#4F8A5B",
        paddingHorizontal: 22,
        paddingVertical: 12,
        borderRadius: 12,
    },
    actionButtonText: {
        color: "#fff",
        fontWeight: "700",
        fontSize: 15,
    },
});
