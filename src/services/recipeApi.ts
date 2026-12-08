import { FridgeMealMatch, MealCategory, MealDetail, MealIngredient, MealSummary } from "../types/Recipe";

// URL de base de l'API publique TheMealDB (clé de test "1")
const API_URL = "https://www.themealdb.com/api/json/v1/1";

/**
 * Fonction utilitaire générique pour appeler un endpoint de TheMealDB et parser le JSON.
 * Évite de répéter fetch + vérification response.ok + response.json() dans chaque fonction.
 */
async function fetchJson<T>(endpoint: string): Promise<T> {
    // Envoie la requête HTTP GET vers l'URL complète
    const response = await fetch(`${API_URL}/${endpoint}`);

    // Lève une erreur explicite si le serveur répond avec un code d'erreur HTTP
    if (!response.ok) {
        throw new Error(`Erreur API (${response.status}) sur ${endpoint}`);
    }

    // Décode le corps de la réponse au format JSON et le retourne typé
    return (await response.json()) as T;
}

/**
 * Récupère toutes les catégories de recettes depuis categories.php.
 */
export async function getCategories(): Promise<MealCategory[]> {
    // Appelle l'endpoint categories.php et récupère le tableau categories
    const data = await fetchJson<{ categories: MealCategory[] | null }>("categories.php");
    // Retourne un tableau vide si l'API renvoie null
    return data.categories ?? [];
}

/**
 * Récupère toutes les recettes d'une catégorie donnée depuis filter.php?c=<category>.
 */
export async function getMealsByCategory(category: string): Promise<MealSummary[]> {
    // Encode le nom de la catégorie pour sécuriser l'URL (espaces, caractères spéciaux)
    const encodedCategory = encodeURIComponent(category);
    // Appelle l'endpoint de filtrage par catégorie
    const data = await fetchJson<{ meals: MealSummary[] | null }>(`filter.php?c=${encodedCategory}`);
    // Retourne un tableau vide si aucune recette n'est trouvée
    return data.meals ?? [];
}

/**
 * Récupère toutes les recettes contenant un ingrédient donné via filter.php?i=<ingredient>.
 */
export async function getMealsByIngredient(ingredientName: string): Promise<MealSummary[]> {
    // Encode le nom de l'ingrédient pour sécuriser l'URL
    const encodedIngredient = encodeURIComponent(ingredientName.trim());
    // Appelle l'endpoint de filtrage par ingrédient
    const data = await fetchJson<{ meals: MealSummary[] | null }>(`filter.php?i=${encodedIngredient}`);
    // Retourne un tableau vide si aucune recette ne correspond
    return data.meals ?? [];
}

/**
 * Cherche des recettes pour une liste d'ingrédients du frigo (un appel par ingrédient)
 * puis trie les recettes : celles avec le plus d'ingrédients possédés en premier,
 * et celles avec un seul ingrédient possédé en bas.
 */
export async function getMealsByFridgeIngredients(ingredientNames: string[]): Promise<FridgeMealMatch[]> {
    // Nettoie et supprime les doublons éventuels dans les noms d'ingrédients
    const uniqueIngredients = Array.from(
        new Set(ingredientNames.map((name) => name.trim()).filter((name) => name.length > 0))
    );

    // S'il n'y a aucun ingrédient dans le frigo, on ne fait aucun fetch et on renvoie vide
    if (uniqueIngredients.length === 0) {
        return [];
    }

    // Lance les recherches en parallèle pour chaque ingrédient du frigo
    const resultsPerIngredient = await Promise.all(
        uniqueIngredients.map(async (ingredient) => ({
            ingredient,
            meals: await getMealsByIngredient(ingredient),
        }))
    );

    // Regroupe les recettes par idMeal pour compter combien d'ingrédients du frigo chacune utilise
    const mealMap = new Map<string, FridgeMealMatch>();

    for (const { ingredient, meals } of resultsPerIngredient) {
        for (const meal of meals) {
            const existing = mealMap.get(meal.idMeal);
            if (existing) {
                // La recette a déjà été trouvée via un autre ingrédient : on incrémente son score
                existing.matchedIngredients.push(ingredient);
                existing.matchCount = existing.matchedIngredients.length;
            } else {
                // Première fois qu'on voit cette recette : on l'initialise avec 1 ingrédient trouvé
                mealMap.set(meal.idMeal, {
                    ...meal,
                    matchedIngredients: [ingredient],
                    matchCount: 1,
                });
            }
        }
    }

    // Trie décroissant sur matchCount (plus d'ingrédients en haut, 1 seul en bas), puis alphabétique
    return Array.from(mealMap.values()).sort(
        (a, b) => b.matchCount - a.matchCount || a.strMeal.localeCompare(b.strMeal)
    );
}

/**
 * Récupère le détail complet d'une recette à partir de son id via lookup.php?i=<id>.
 */
export async function getMealById(id: string): Promise<MealDetail | null> {
    // Encode l'identifiant pour éviter tout problème dans l'URL
    const encodedId = encodeURIComponent(id);
    // Appelle l'endpoint de détail par identifiant
    const data = await fetchJson<{ meals: MealDetail[] | null }>(`lookup.php?i=${encodedId}`);
    // L'API renvoie un tableau d'un seul élément : on retourne le premier ou null
    return data.meals?.[0] ?? null;
}

/**
 * Extrait la liste propre des ingrédients et quantités (strIngredient1..20 / strMeasure1..20).
 */
export function extractIngredients(meal: MealDetail): MealIngredient[] {
    // Tableau résultat qui contiendra uniquement les ingrédients renseignés
    const ingredients: MealIngredient[] = [];

    // TheMealDB expose au maximum 20 champs numérotés de 1 à 20
    for (let i = 1; i <= 20; i++) {
        // Récupère et nettoie le nom de l'ingrédient courant
        const name = meal[`strIngredient${i}`]?.trim();
        // Récupère et nettoie la mesure associée (chaîne vide par défaut)
        const measure = meal[`strMeasure${i}`]?.trim() ?? "";

        // On n'ajoute l'élément que si le nom de l'ingrédient n'est pas vide
        if (name) {
            ingredients.push({ name, measure });
        }
    }

    return ingredients;
}

/**
 * Découpe le texte brut des instructions en étapes lisibles.
 * Supprime les lignes ne contenant que de la ponctuation ou des numéros (ex: ".", "1.", "2.").
 */
export function splitInstructions(instructions: string): string[] {
    return instructions
        .split(/\r?\n/) // Découpe sur les retours à la ligne Windows (\r\n) ou Unix (\n)
        .map((step) => step.trim()) // Supprime les espaces inutiles en début et fin de ligne
        .map((step) => step.replace(/^(\d+[.)]|[-•.])\s*/, "")) // Retire un éventuel préfixe ("1. ", "• ", ". ")
        .filter((step) => /[a-zA-ZÀ-ÿ]/.test(step)); // Ne garde que les lignes contenant du vrai texte
}
