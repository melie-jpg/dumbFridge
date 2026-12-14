import { Ingredient } from "@/types/Ingredient";
import { Diet, Preferences } from "@/types/Preferences";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

type PreferencesContextType = {
    preferences: Preferences;
    loading: boolean;
    addAllergy: (ingredient: Ingredient) => void;
    removeAllergy: (id: string) => void;
    updateDiet: (diet: Diet) => void;
    updateShoppingIntervalDays: (days?: number) => void;
    savePreferences: () => Promise<void>;
};

const STORAGE_KEY = "userPreferences";

const DEFAULT_PREFERENCES: Preferences = {
    allergies: [],
    diet: "No restrictions"
};

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
    const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadPreferences() {
            try {
                const data = await AsyncStorage.getItem(STORAGE_KEY);

                if (data) {
                    const savedPreferences = JSON.parse(data) as Partial<Preferences> & {
                        mealsPerWeek?: number;
                    };
                    const legacyInterval =
                        savedPreferences.mealsPerWeek !== undefined &&
                        Number.isFinite(savedPreferences.mealsPerWeek) &&
                        savedPreferences.mealsPerWeek > 0
                            ? Math.max(
                                  2,
                                  Math.min(7, Math.floor(7 / savedPreferences.mealsPerWeek))
                              )
                            : undefined;
                    const shoppingIntervalDays =
                        savedPreferences.shoppingIntervalDays ?? legacyInterval;

                    setPreferences({
                        allergies: savedPreferences.allergies ?? [],
                        diet: savedPreferences.diet ?? DEFAULT_PREFERENCES.diet,
                        ...(shoppingIntervalDays !== undefined &&
                        Number.isInteger(shoppingIntervalDays) &&
                        shoppingIntervalDays >= 2 &&
                        shoppingIntervalDays <= 7
                            ? { shoppingIntervalDays }
                            : {}),
                    });
                }
            } catch (error) {
                console.error("Failed to load preferences", error);
            } finally {
                setLoading(false);
            }
        }

        void loadPreferences();
    }, []);

    async function savePreferences() {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    }

    function addAllergy(ingredient: Ingredient) {
        setPreferences(previous => {
            if (previous.allergies.some(item => item.idIngredient === ingredient.idIngredient)) {
                return previous;
            }

            return { ...previous, allergies: [...previous.allergies, ingredient] };
        });
    }

    function removeAllergy(id: string) {
        setPreferences(previous => ({
            ...previous,
            allergies: previous.allergies.filter(item => item.idIngredient !== id)
        }));
    }

    function updateDiet(diet: Diet) {
        setPreferences(previous => ({ ...previous, diet }));
    }

    function updateShoppingIntervalDays(days?: number) {
        setPreferences(previous => ({ ...previous, shoppingIntervalDays: days }));
    }

    return <PreferencesContext.Provider value={{ preferences, loading, addAllergy, removeAllergy, updateDiet, updateShoppingIntervalDays, savePreferences }}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
    const context = useContext(PreferencesContext);

    if (!context) throw new Error("Missing PreferencesProvider");

    return context;
}