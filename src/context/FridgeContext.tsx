import { Food } from "@/types/Food";
import { Ingredient } from "@/types/Ingredient";
import { createContext, ReactNode, useContext, useState } from "react";

type FridgeContextType = {
    foods: Food[];
    addFood: (ingredient: Ingredient) => void;
    removeFood: (id: string) => void;
    updateQuantity: (id: string, quantity: number) => void;
};

const FridgeContext = createContext<FridgeContextType | undefined>(undefined);

export function FridgeProvider({ children }: { children: ReactNode }) {
    const [foods, setFoods] = useState<Food[]>([]);

    function addFood(ingredient: Ingredient) {
        setFoods(previous => {
            const existing = previous.find(food => food.ingredient.idIngredient === ingredient.idIngredient);

            if (existing) {
                return previous.map(food => food.ingredient.idIngredient === ingredient.idIngredient ? { ...food, quantity: food.quantity + 1 } : food);
            }

            return [...previous, { ingredient, quantity: 1, unit: "pcs" }];
        });
    }

    function removeFood(id: string) {
        setFoods(previous => previous.filter(food => food.ingredient.idIngredient !== id));
    }

    function updateQuantity(id: string, quantity: number) {
        if (quantity < 1) return;

        setFoods(previous => previous.map(food => food.ingredient.idIngredient === id ? { ...food, quantity } : food));
    }

    return <FridgeContext.Provider value={{ foods, addFood, removeFood, updateQuantity }}>{children}</FridgeContext.Provider>;
}

export function useFridge() {
    const context = useContext(FridgeContext);

    if (!context) throw new Error("Missing FridgeProvider");

    return context;
}