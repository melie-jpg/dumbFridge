import { Ingredient } from "./Ingredient";

export type Food = {
    ingredient: Ingredient;
    quantity: number;
    unit: string;
};