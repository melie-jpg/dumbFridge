export type IngredientCategory = "liquid" | "solid" | "countable";

export type IngredientRule = {
    category: IngredientCategory;
    pieceLabel?: string;
    gramsPerMilliliter?: number;
    gramsPerCup?: number;
};

export const INGREDIENT_ALIASES: Record<string, string> = {
    "bell peppers": "bell pepper",
    bun: "buns",
    cilantro: "coriander leaves",
    "cilantro leaves": "coriander leaves",
    coriander: "coriander leaves",
    "coriander leaf": "coriander leaves",
    "coriander leaves": "coriander leaves",
    "double cream": "cream",
    "heavy cream": "cream",
    "whole milk": "milk",
    "skimmed milk": "milk",
    "parmesan cheese": "parmesan",
    "sesame seed burger buns": "buns",
    "burger buns": "buns",
    "hamburger buns": "buns",
    "ground turmeric": "turmeric powder",
    turmeric: "turmeric powder",
    "turmeric powder": "turmeric powder",
    "vegetable oil": "oil",
    "olive oil": "oil",
    "sunflower oil": "oil",
    "canola oil": "oil",
    "peanut oil": "oil",
    "sesame oil": "oil",
    "chicken broth": "chicken stock",
    "chicken stock": "chicken stock",
    "beef broth": "beef stock",
    "vegetable broth": "vegetable stock",
};

// Volume weights are approximate and only applied to the ingredients listed here.
export const INGREDIENT_RULES: Record<string, IngredientRule> = {
    apple: { category: "countable", pieceLabel: "apple" },
    banana: { category: "countable", pieceLabel: "banana" },
    beer: { category: "liquid", gramsPerMilliliter: 1.01 },
    beef: { category: "solid" },
    broth: { category: "liquid", gramsPerMilliliter: 1 },
    butter: { category: "solid", gramsPerCup: 227 },
    buns: { category: "countable", pieceLabel: "bun" },
    cabbage: { category: "countable", pieceLabel: "cabbage" },
    carrot: { category: "countable", pieceLabel: "carrot" },
    "chicken stock": { category: "liquid", gramsPerMilliliter: 1 },
    "beef stock": { category: "liquid", gramsPerMilliliter: 1 },
    chicken: { category: "countable", pieceLabel: "chicken" },
    cheese: { category: "solid" },
    "coriander leaves": { category: "solid", gramsPerCup: 16 },
    cream: { category: "liquid", gramsPerMilliliter: 1 },
    "coconut milk": { category: "liquid", gramsPerMilliliter: 1.02 },
    cucumber: { category: "countable", pieceLabel: "cucumber" },
    egg: { category: "countable", pieceLabel: "egg" },
    flour: { category: "solid", gramsPerCup: 125 },
    garlic: { category: "countable", pieceLabel: "clove" },
    "fish sauce": { category: "liquid", gramsPerMilliliter: 1.1 },
    honey: { category: "liquid", gramsPerMilliliter: 1.42 },
    juice: { category: "liquid", gramsPerMilliliter: 1.04 },
    ketchup: { category: "liquid", gramsPerMilliliter: 1.1 },
    lemon: { category: "countable", pieceLabel: "lemon" },
    lime: { category: "countable", pieceLabel: "lime" },
    milk: { category: "liquid", gramsPerMilliliter: 1.03 },
    mushroom: { category: "solid" },
    oil: { category: "liquid", gramsPerMilliliter: 0.92 },
    onion: { category: "countable", pieceLabel: "onion" },
    orange: { category: "countable", pieceLabel: "orange" },
    parmesan: { category: "solid", gramsPerCup: 100 },
    potato: { category: "countable", pieceLabel: "potato" },
    rice: { category: "solid", gramsPerCup: 185 },
    salt: { category: "solid" },
    "soy sauce": { category: "liquid", gramsPerMilliliter: 1.07 },
    stock: { category: "liquid", gramsPerMilliliter: 1 },
    "vegetable stock": { category: "liquid", gramsPerMilliliter: 1 },
    sugar: { category: "solid", gramsPerCup: 200 },
    tomato: { category: "countable", pieceLabel: "tomato" },
    "tomato sauce": { category: "liquid", gramsPerMilliliter: 1.1 },
    "turmeric powder": { category: "solid" },
    vinegar: { category: "liquid", gramsPerMilliliter: 1.01 },
    water: { category: "liquid", gramsPerMilliliter: 1 },
    wine: { category: "liquid", gramsPerMilliliter: 0.99 },
    "apple juice": { category: "liquid", gramsPerMilliliter: 1.04 },
    "orange juice": { category: "liquid", gramsPerMilliliter: 1.04 },
    "lemon juice": { category: "liquid", gramsPerMilliliter: 1.03 },
};

export function getIngredientRule(name: string): IngredientRule | undefined {
    return INGREDIENT_RULES[name];
}
