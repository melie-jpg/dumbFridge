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
        loadPreferences();
    }, []);

    async function loadPreferences() {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEY);

            if (data) {
                setPreferences(JSON.parse(data));
            }
        } catch (error) {
            console.error("Failed to load preferences", error);
        } finally {
            setLoading(false);
        }
    }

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

    return <PreferencesContext.Provider value={{ preferences, loading, addAllergy, removeAllergy, updateDiet, savePreferences }}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
    const context = useContext(PreferencesContext);

    if (!context) throw new Error("Missing PreferencesProvider");

    return context;
}