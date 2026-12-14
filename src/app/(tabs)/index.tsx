import FridgeIllustration from "@/components/home/FridgeIllustration";
import { useFridge } from "@/context/FridgeContext";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
    const router = useRouter();
    const { foods } = useFridge();

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.logo}>dumbFridge.</Text>
                    <MaterialCommunityIcons name="leaf" size={26} color="#397D54" />
                </View>

                <View>
                    <Text style={styles.title}>What&apos;s cooking?</Text>
                    <Text style={styles.subtitle}>Less waste. More taste.</Text>
                </View>

                <View style={styles.hero}>
                    <FridgeIllustration />
                    <Text style={styles.heroTitle}>Good food starts here.</Text>
                    <Text style={styles.heroText}>Turn the ingredients you already have into delicious meals.</Text>
                </View>

                <Pressable style={styles.fridgeButton} onPress={() => router.push("/fridge")}>
                    <View style={styles.iconContainer}>
                        <MaterialCommunityIcons name="fridge-outline" size={30} color="#397D54" />
                    </View>

                    <View style={styles.buttonContent}>
                        <Text style={styles.buttonTitle}>My Fridge</Text>
                        <Text style={styles.buttonSubtitle}>{foods.length} ingredients available</Text>
                    </View>

                    <MaterialCommunityIcons name="chevron-right" size={26} color="#397D54" />
                </Pressable>

                <Pressable style={styles.recipeButton} onPress={() => router.push("/fridgeRecipes")}>
                    <MaterialCommunityIcons name="chef-hat" size={30} color="#FFFFFF" />

                    <View style={styles.buttonContent}>
                        <Text style={styles.recipeTitle}>Find recipes</Text>
                        <Text style={styles.recipeSubtitle}>Discover your next meal</Text>
                    </View>

                    <MaterialCommunityIcons name="chevron-right" size={26} color="#FFFFFF" />
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F4F7F2" },
    content: { padding: 22, gap: 24, paddingBottom: 110 },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    logo: { fontSize: 24, fontWeight: "900", color: "#254B36" },
    title: { fontSize: 34, fontWeight: "800", color: "#203C2C" },
    subtitle: { fontSize: 16, color: "#78877C", marginTop: 5 },
    hero: { backgroundColor: "#DCEBDD", borderRadius: 28, padding: 20, alignItems: "center", gap: 10 },
    heroTitle: { fontSize: 22, fontWeight: "bold", color: "#254B36" },
    heroText: { fontSize: 15, color: "#607663", textAlign: "center", lineHeight: 22 },
    fridgeButton: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 16, flexDirection: "row", alignItems: "center", gap: 15 },
    iconContainer: { backgroundColor: "#E2EEE3", borderRadius: 14, padding: 12 },
    buttonContent: { flex: 1, gap: 5 },
    buttonTitle: { fontSize: 18, fontWeight: "bold", color: "#254B36" },
    buttonSubtitle: { fontSize: 13, color: "#78877C" },
    recipeButton: { backgroundColor: "#254B36", borderRadius: 20, padding: 20, flexDirection: "row", alignItems: "center", gap: 15 },
    recipeTitle: { fontSize: 18, fontWeight: "bold", color: "#FFFFFF" },
    recipeSubtitle: { fontSize: 13, color: "#C9DDCE" }
});