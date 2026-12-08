# Choisir et tester l'API (adresses liste et détail)

**Projet :** Dumbfridge — « dumb fridge smart dinner »
**API choisie :** TheMealDB
**Responsable Choix API :** Thomas Martinez

---

## 1. Pourquoi TheMealDB

- API gratuite de recherche et de consultation de recettes de cuisine
- Réponses au format JSON (noms, ingrédients, quantités, instructions, images)
- Clé de test publique : `1` (aucune inscription nécessaire)
- Simple à appeler depuis React Native avec `fetch`

## 2. Adresse « liste » (recherche par nom)

```
https://www.themealdb.com/api/json/v1/1/search.php?s=chicken
```

- Paramètre `s` : mot-clé recherché dans le nom de la recette
- Renvoie `{ "meals": [ ... ] }` : un tableau de recettes **complètes**
- Testée : 25 recettes renvoyées pour `chicken`
- Si aucun résultat : `{ "meals": null }` (à gérer dans l'écran liste)

Champs utiles pour l'écran « Liste des recettes » :

| Champ | Contenu |
|---|---|
| `idMeal` | identifiant de la recette (sert pour l'adresse détail) |
| `strMeal` | nom de la recette |
| `strMealThumb` | URL de l'image |
| `strCategory` | catégorie (Chicken, Beef…) |
| `strArea` | origine (France, Japan…) |

## 3. Adresse « détail » (recherche par identifiant)

```
https://www.themealdb.com/api/json/v1/1/lookup.php?i=52772
```

- Paramètre `i` : `idMeal` obtenu dans la liste (ici `52772`, exemple de la documentation)
- Renvoie `{ "meals": [ { ... } ] }` : un tableau d'**un seul** élément, donc `data.meals[0]`

Champs utiles pour l'écran « Détail d'une recette » :

| Champ | Contenu |
|---|---|
| `strMeal` | nom |
| `strMealThumb` | image |
| `strInstructions` | préparation (texte avec retours à la ligne `\r\n`) |
| `strIngredient1` … `strIngredient20` | ingrédients (chaîne vide si non utilisé) |
| `strMeasure1` … `strMeasure20` | quantités associées |
| `strYoutube` | lien vidéo (peut être vide) |

## 4. Exemple de code

```js
const BASE = 'https://www.themealdb.com/api/json/v1/1';

// Liste : recherche par nom
export async function searchMeals(query) {
  const res = await fetch(`${BASE}/search.php?s=${encodeURIComponent(query)}`);
  const data = await res.json();
  return data.meals ?? [];
}

// Détail : recette par identifiant
export async function getMealById(id) {
  const res = await fetch(`${BASE}/lookup.php?i=${id}`);
  const data = await res.json();
  return data.meals ? data.meals[0] : null;
}

// Ingrédients + quantités sous forme de tableau propre
export function getIngredients(meal) {
  const items = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`]?.trim();
    const measure = meal[`strMeasure${i}`]?.trim();
    if (name) items.push({ name, measure });
  }
  return items;
}
```

## 5. Limites à connaître pour le projet

- **Pas de prix** : le calcul du budget devra reposer sur nos propres estimations.
- **Ingrédients et quantités en anglais**, avec des unités variées (`cup`, `tbsp`, `1 large`, `To taste`…) traduire sur l'UI ou faire l'application en anglais.
- **Pas de recherche par plusieurs ingrédients** avec la clé gratuite. L'adresse `filter.php?i=chicken` (filtre sur un seul ingrédient, renvoie seulement `idMeal`, `strMeal`, `strMealThumb`) est une piste pour « idées de recettes à partir du frigo » : **à tester**.
- **Pas de filtre** « régime alimentaire » direct (seulement par catégorie, par ex. `Vegetarian`, `Vegan`).
- **Filtre multi-ingrédients** : réservé aux supporters (V2), non utilisable avec la clé gratuite

## 6. Statut des tests

[x] Adresse liste search.php?s=chicken : testée, JSON valide
[x] Adresse détail lookup.php?i=52772 : présente dans la documentation officielle (themealdb.com/api.php et guide API), renvoie { "meals": [ { ... } ] } ; appel direct non réalisé, à confirmer dans le navigateur
[x] filter.php?i=chicken_breast : présente dans la documentation officielle avec un exemple de réponse (liste de strMeal, strMealThumb, idMeal)
