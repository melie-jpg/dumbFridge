import { FridgeProvider } from "@/context/FridgeContext";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { Tabs } from "expo-router";
import { Text } from "react-native";

export default function TabLayout() {
    return (
      <PreferencesProvider>
          <FridgeProvider>
              <Tabs screenOptions={{
                  tabBarActiveTintColor: "#4F8A5B",
                  tabBarInactiveTintColor: "#9CA3AF",
                  tabBarStyle: {
                      backgroundColor: "#fff",
                      borderTopColor: "#F3F4F6",
                      borderTopWidth: 1,
                      height: 60,
                      paddingBottom: 8,
                  },
                  tabBarLabelStyle: {
                      fontSize: 12,
                      fontWeight: "600",
                  },
                  headerStyle: { backgroundColor: "#4F8A5B" },
                  headerTintColor: "#fff",
                  headerTitleStyle: { fontWeight: "700", fontSize: 18 },
              }}>
                  <Tabs.Screen name="index" options={{
                      title: "Home",
                      headerShown: false,
                      tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>🏠</Text>,
                  }} />

                  <Tabs.Screen name="fridge" options={{
                      title: "Fridge",
                      headerShown: false,
                      tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>🧊</Text>,
                  }} />

                  <Tabs.Screen name="recipeList" options={{
                      title: "Recipes",
                      tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>📋</Text>,
                  }} />
                  <Tabs.Screen name="configuration" options={{ 
                    title: "Settings", 
                    headerShown: false, tabBarIcon: ({ color }) => 
                    <Text style={{ color, fontSize: 22 }}>⚙️</Text> }} />
              </Tabs>
          </FridgeProvider>
        </PreferencesProvider>
    );
}