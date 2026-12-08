import { Food } from "./Food";

// Type historique du projet pour une recette locale
export type Recipe = {
    ingredients_list: Food[];
    instructions: string;
    id: string;
};

// Représente une catégorie renvoyée par l'endpoint categories.php de TheMealDB
export type MealCategory = {
    idCategory: string; // Identifiant unique de la catégorie
    strCategory: string; // Nom de la catégorie (ex: "Seafood", "Dessert")
    strCategoryThumb: string; // URL de l'image miniature de la catégorie
    strCategoryDescription: string; // Description textuelle de la catégorie
};

// Représente un résumé de recette renvoyé par l'endpoint filter.php?c=...
export type MealSummary = {
    idMeal: string; // Identifiant unique de la recette (sert pour lookup.php?i=...)
    strMeal: string; // Nom de la recette
    strMealThumb: string; // URL de l'image miniature de la recette
};

// Représente un couple ingrédient + quantité formaté pour l'affichage
export type MealIngredient = {
    name: string; // Nom de l'ingrédient (ex: "Chicken")
    measure: string; // Quantité associée (ex: "200g")
};

// Représente une recette trouvée à partir du frigo, enrichie du nombre d'ingrédients correspondants
export type FridgeMealMatch = MealSummary & {
    matchedIngredients: string[]; // Noms des ingrédients du frigo présents dans cette recette
    matchCount: number; // Nombre total d'ingrédients du frigo présents dans cette recette
};

// Représente le détail complet d'une recette renvoyé par lookup.php?i=...
export type MealDetail = {
    idMeal: string; // Identifiant unique de la recette
    strMeal: string; // Nom complet de la recette
    strCategory: string; // Catégorie de la recette
    strArea: string; // Origine géographique (ex: "French", "Japanese")
    strInstructions: string; // Texte brut des étapes de préparation
    strMealThumb: string; // URL de l'image de la recette
    // Index signature pour accéder dynamiquement à strIngredient1..20 et strMeasure1..20
    [key: string]: string | null;
};
