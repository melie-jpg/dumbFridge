# Choisir et tester l'API de recettes

**Projet :** Dumbfridge — « dumb fridge smart dinner »

**API choisie :** TheMealDB
**Responsable du choix :** Thomas Martinez

---

## 1. Pourquoi TheMealDB

- API de recettes avec des endpoints de recherche, de filtrage et de détail.
- Réponses JSON comprenant les noms, ingrédients, mesures, instructions et images.
- La clé publique `1` est utilisée par le projet.
- L'API est appelée avec `fetch` depuis l'application.

## 2. Adresses utilisées

Les appels sont centralisés dans [`src/services/recipeApi.ts`](./src/services/recipeApi.ts).

| Besoin dans l'application | Endpoint | Données renvoyées |
|---|---|---|
| Charger les catégories | `categories.php` | Catégories |
| Lister les recettes d'une catégorie | `filter.php?c=<category>` | Résumés de recettes |
| Chercher les recettes correspondant à un ingrédient | `filter.php?i=<ingredient>` | Résumés de recettes |
| Afficher le détail d'une recette | `lookup.php?i=<idMeal>` | Détail complet, dans `meals[0]` |

L'écran « Recettes du frigo » appelle le filtre par ingrédient une fois par ingrédient présent. L'application regroupe ensuite les résultats par `idMeal` et les trie selon le nombre d'ingrédients correspondants. Il s'agit d'une combinaison côté application, pas d'une recherche multi-ingrédients effectuée en un seul appel à TheMealDB.

L'endpoint de recherche par nom est également disponible :

```text
https://www.themealdb.com/api/json/v1/1/search.php?s=chicken
```

Il n'est pas utilisé par les appels actuels de l'application.

## 3. Forme des réponses

Les endpoints de liste et de filtre renvoient des résumés comprenant notamment :

| Champ | Contenu |
|---|---|
| `idMeal` | Identifiant de recette, utilisé par `lookup.php` |
| `strMeal` | Nom de la recette |
| `strMealThumb` | URL de la miniature |

Le détail d'une recette renvoie généralement un tableau `meals` contenant un élément. Il comprend notamment `strInstructions`, `strMealThumb`, `strIngredient1` à `strIngredient20` et `strMeasure1` à `strMeasure20`. Les ingrédients et les mesures sont des chaînes libres ; une mesure ou un ingrédient peut être vide. `meals` peut aussi valoir `null` lorsqu'aucun résultat n'est trouvé.

## 4. Traitement dans l'application

Le service [`src/services/recipeApi.ts`](./src/services/recipeApi.ts) :

- vérifie le statut HTTP avant de lire le JSON ;
- retourne une liste vide pour une réponse de liste sans résultats ;
- retourne `null` si l'identifiant ne correspond à aucune recette ;
- extrait les paires non vides `strIngredientN` / `strMeasureN` ;
- découpe les instructions en lignes lisibles ;
- propage les erreurs réseau, HTTP et JSON afin qu'elles puissent être traitées par l'écran.

Les noms et mesures fournis par l'API sont principalement en anglais et ne suivent pas un format d'unité uniforme. La liste de courses analyse ces chaînes séparément lors de l'ajout des ingrédients.

## 5. Limites

- L'API ne fournit pas de prix ; l'application utilise ses propres estimations.
- Le filtre `filter.php?i=` prend un seul ingrédient par requête. Le regroupement des résultats de plusieurs ingrédients est fait côté application.
- Les catégories ne constituent pas un filtre nutritionnel détaillé (par exemple, régime ou allergènes).
- Les résultats et les données de recettes dépendent du contenu maintenu par TheMealDB.

## 6. Tests et vérifications

### Tests automatisés locaux

La suite Jest du service est conservée dans [`src/services/recipeApi.test.ts`](./src/services/recipeApi.test.ts). Elle simule `fetch`, afin de vérifier les comportements sans dépendre de la disponibilité de TheMealDB.

| Fonction ou comportement | Cas couverts |
|---|---|
| Catégories, catégories de recettes, filtre par ingrédient | URL appelée, paramètres encodés, réponse vide |
| Détail | ID encodé, détail retourné et recette absente |
| Recettes du frigo | Liste d'ingrédients vide, suppression des doublons, réponses sans résultat, regroupement par `idMeal` et tri |
| Extraction des ingrédients | Champs `strIngredient1` à `strIngredient20`, espaces superflus, ingrédient vide et mesure absente |
| Instructions | Retours à la ligne Windows/Unix, numéros, puces et lignes sans texte |
| Erreurs | HTTP non réussi, erreur réseau et JSON invalide |

Commande pour exécuter les tests Jest et la vérification TypeScript :

```text
npm test
```

### Appels directs à TheMealDB

Les trois appels ci-dessous ont été exécutés depuis l'environnement local. Ils ont répondu avec HTTP `200` et des données de la forme attendue :

| URL testée | Vérification de la réponse |
|---|---|
| `search.php?s=chicken` | `meals` est un tableau non vide contenant les champs de résumé |
| `lookup.php?i=52772` | `meals` contient un détail avec `strInstructions` |
| `filter.php?i=chicken_breast` | `meals` est un tableau non vide contenant les champs de résumé |

Ces appels directs ne font pas partie de `npm test`. Les quantités de résultats peuvent varier avec le contenu de l'API.
