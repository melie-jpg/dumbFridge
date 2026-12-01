import AppTabs from "@/components/app-tabs";
import { FridgeProvider } from "@/context/FridgeContext";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
    const colorScheme = useColorScheme();

    return (
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
            <FridgeProvider>
                <AppTabs />
            </FridgeProvider>
        </ThemeProvider>
    );
}