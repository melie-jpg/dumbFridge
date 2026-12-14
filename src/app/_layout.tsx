import { FridgeProvider } from "@/context/FridgeContext";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { ShoppingProvider } from "@/context/ShoppingContext";
import { Stack } from "expo-router";

/**
 * Layout racine de l'application :
 * - Fournit les contextes globaux (PreferencesProvider, FridgeProvider).
 * - Utilise un Stack pour empiler les écrans de détail (ex: /recipe/[id]) par-dessus les onglets.
 */
export default function RootLayout() {
    return (
        <PreferencesProvider>
            <FridgeProvider>
                <ShoppingProvider>
                    <Stack screenOptions={{ headerShown: false }}>
                        {/* Groupe d'onglets principaux */}
                        <Stack.Screen name="(tabs)" />

                        {/* Page des recettes suggérées selon le contenu du frigo */}
                        <Stack.Screen
                            name="fridgeRecipes"
                            options={{
                                headerShown: true,
                                title: "Recettes du frigo",
                                headerStyle: { backgroundColor: "#4F8A5B" },
                                headerTintColor: "#fff",
                                headerTitleStyle: { fontWeight: "700", fontSize: 18 },
                            }}
                        />

                        {/* Page détail d'une recette, affichée par-dessus les onglets */}
                        <Stack.Screen
                            name="recipe/[id]"
                            options={{
                                headerShown: true,
                                title: "Recette",
                                headerStyle: { backgroundColor: "#4F8A5B" },
                                headerTintColor: "#fff",
                                headerTitleStyle: { fontWeight: "700", fontSize: 18 },
                            }}
                        />
                    </Stack>
                </ShoppingProvider>
            </FridgeProvider>
        </PreferencesProvider>
    );
}
