# Liste de courses — récapitulatif

## Ce que l'application permet de faire

- Depuis une recette, ajouter à la liste les ingrédients qui ne sont pas dans le frigo.
- Regrouper les ingrédients communs à plusieurs recettes. Les unités convertibles sont d'abord harmonisées en métrique, puis les quantités sont additionnées. Répéter la même action ne double pas la quantité, mais planifier cette recette un autre jour compte une nouvelle occurrence.
- Planifier une recette pour aujourd'hui ou l'un des six prochains jours.
- Retrouver dans **Shopping** les repas prévus et les ingrédients à acheter.
- Cocher un article comme acheté, le retirer de la liste ou vider le planning.
- Voir le total estimé des articles qui restent à acheter.

Les estimations de prix sont basées sur Carrefour. Elles sont indicatives, définies dans l'application et ne sont pas récupérées en temps réel.
Le magasin est indiqué à l'écran, et la partie courses est affichée en anglais comme le reste de l'application.

## Comment fonctionne le planning et la date conseillée

Pour planifier un repas, ouvre sa fiche, choisis une date parmi les sept prochains jours (aujourd'hui compris), puis appuie sur **Plan meal**. La recette et ses ingrédients sont enregistrés sur l'appareil. Les ingrédients absents du frigo sont ajoutés à la liste et regroupés avec ceux des autres recettes.

Les unités de poids et de volume reconnues sont converties en métrique et les quantités compatibles sont additionnées : par exemple, `1 lb` s'affiche `454 g`, et `1 cup` vaut `250 ml`. Les poids sont convertis en grammes ou kilogrammes, les volumes en millilitres ou litres. On ne mélange jamais poids et volume. Les mesures impossibles à convertir sans supposition, comme `1 onion`, `1 can` ou `to taste`, restent telles quelles. Pour faciliter la lecture, les nombres sont arrondis à l'entier le plus proche, sauf lorsqu'ils correspondent exactement à un demi, affiché avec une virgule (par exemple `1,5 kg`).

Quand un ingrédient de la liste est présent dans le frigo, il n'apparaît plus dans **Shopping** et n'est plus compté dans le total ni dans le calcul de la date. Il réapparaît s'il est retiré du frigo. La vérification se fait par nom : l'application ne compare pas la quantité en stock à celle demandée par la recette.

La date conseillée dépend d'abord des repas prévus. L'application cherche le premier repas à venir qui nécessite encore un ingrédient non acheté, puis conseille de faire les courses la veille. Si le repas est aujourd'hui, la date conseillée est aujourd'hui. Les repas passés ne sont pas pris en compte.

Si aucun repas prévu ne nécessite d'article à acheter, l'application se base sur la fréquence choisie dans **Settings** : tous les 2 à 7 jours. Si la liste ne contient rien à acheter, aucune date n'est proposée. Une date choisie manuellement est conservée ; appuie sur **Use suggested date** pour revenir à la suggestion.

Retirer un repas du planning ne supprime pas automatiquement ses ingrédients de la liste : ils peuvent encore servir pour une autre recette. Le bouton **Clear plan** efface à la fois la liste et le planning.

Le planning et la liste sont sauvegardés ensemble sur l'appareil avec AsyncStorage. Les dates sont enregistrées au format local `YYYY-MM-DD`.

## Fichiers créés pour la fonctionnalité

- `src/app/(tabs)/shopping.tsx` — écran de la liste, du planning et de la date conseillée.
- `src/context/ShoppingContext.tsx` — gestion et sauvegarde des articles et des repas planifiés.
- `src/services/shoppingService.ts` — comparaison avec le frigo, conversion métrique, regroupement des ingrédients et estimations Carrefour.
- `src/types/Shopping.ts` — types des articles et des repas planifiés.
- `src/utils/shoppingDate.ts` — calcul pur de la date et gestion des dates locales.

## Fichiers existants adaptés

- `src/app/_layout.tsx` — ajout du contexte des courses.
- `src/app/(tabs)/_layout.tsx` — ajout de l'onglet Shopping et ajustement de l'ordre des onglets.
- `src/app/(tabs)/configuration.tsx` — réglage de la fréquence des courses.
- `src/app/recipe/[id].tsx` — affichage des mesures métriques, ajout d'ingrédients et planification d'un repas.
- `src/context/PreferencesContext.tsx` et `src/types/Preferences.ts` — sauvegarde et migration de la fréquence des courses.
- `package.json` et `package-lock.json` — ajout des outils de lint et des scripts de validation.
- `eslint.config.js` — configuration ESLint.

## À savoir

- L'application ne tient pas compte des dates de péremption.
- Le planning gère les occurrences de recettes, mais pas le nombre de portions.
- Les prix Carrefour sont des estimations fixes par ingrédient. Ils ne sont ni actualisés en direct, ni recalculés selon la quantité cumulée.
