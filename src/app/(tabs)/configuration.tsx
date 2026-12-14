import IngredientSearch from "@/components/fridge/IngredientSearch";
import { usePreferences } from "@/context/PreferencesContext";
import { DIETS } from "@/types/Preferences";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ConfigurationScreen() {
    const { preferences, loading, addAllergy, removeAllergy, updateDiet, updateShoppingIntervalDays, savePreferences } = usePreferences();
    const [showSearch, setShowSearch] = useState(false);
    const [saving, setSaving] = useState(false);

    async function handleSave() {
        setSaving(true);

        try {
            await savePreferences();
            Alert.alert("Success", "Your preferences have been saved.");
        } catch {
            Alert.alert("Error", "Failed to save preferences.");
        } finally {
            setSaving(false);
        }
    }

    if (loading) return <ActivityIndicator size="large" color="#397D54" />;

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.title}>Settings</Text>
                <Text style={styles.subtitle}>Make dumbFridge work for you.</Text>

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialCommunityIcons name="shield-alert-outline" size={26} color="#397D54" />
                        <Text style={styles.sectionTitle}>Food allergies</Text>
                    </View>

                    <Text style={styles.description}>Select the ingredients you need to avoid.</Text>

                    <View style={styles.allergies}>
                        {preferences.allergies.map(ingredient => (
                            <Pressable key={ingredient.idIngredient} style={styles.allergyTag} onPress={() => removeAllergy(ingredient.idIngredient)}>
                                <Text style={styles.allergyText}>{ingredient.strIngredient}</Text>
                                <MaterialCommunityIcons name="close" size={16} color="#A3453D" />
                            </Pressable>
                        ))}
                    </View>

                    {preferences.allergies.length === 0 && <Text style={styles.description}>No ingredients selected.</Text>}

                    <Pressable style={styles.addButton} onPress={() => setShowSearch(true)}>
                        <MaterialCommunityIcons name="plus" size={22} color="#397D54" />
                        <Text style={styles.addText}>Add ingredient</Text>
                    </Pressable>
                </View>

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialCommunityIcons name="leaf" size={26} color="#397D54" />
                        <Text style={styles.sectionTitle}>Dietary preferences</Text>
                    </View>

                    <Text style={styles.description}>Choose your dietary lifestyle.</Text>

                    {DIETS.map(diet => (
                        <Pressable key={diet} style={[styles.dietOption, preferences.diet === diet && styles.selectedDiet]} onPress={() => updateDiet(diet)}>
                            <Text style={styles.dietText}>{diet}</Text>
                            <MaterialCommunityIcons name={preferences.diet === diet ? "radiobox-marked" : "radiobox-blank"} size={24} color={preferences.diet === diet ? "#397D54" : "#BBBBBB"} />
                        </Pressable>
                    ))}
                </View>

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <MaterialCommunityIcons name="calendar-clock" size={26} color="#397D54" />
                        <Text style={styles.sectionTitle}>Shopping frequency</Text>
                    </View>

                    <Text style={styles.description}>
                        How often do you want to go shopping?
                    </Text>

                    <View style={styles.frequencyOptions}>
                        {Array.from({ length: 6 }, (_, index) => index + 2).map(days => {
                            const selected = preferences.shoppingIntervalDays === days;

                            return (
                                <Pressable
                                    key={days}
                                    style={[styles.frequencyOption, selected && styles.selectedFrequencyOption]}
                                    onPress={() => updateShoppingIntervalDays(days)}
                                >
                                    <Text style={[styles.frequencyOptionText, selected && styles.selectedFrequencyOptionText]}>
                                        {days}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    <Text style={styles.description}>
                        {preferences.shoppingIntervalDays
                            ? `Every ${preferences.shoppingIntervalDays} days`
                            : "Select an interval of 2–7 days for your shopping date suggestion."}
                    </Text>

                    {preferences.shoppingIntervalDays !== undefined && (
                        <Pressable
                            style={styles.clearMealsOption}
                            onPress={() => updateShoppingIntervalDays(undefined)}
                        >
                            <Text style={styles.clearMealsOptionText}>Clear selection</Text>
                        </Pressable>
                    )}
                </View>

                <Pressable style={styles.saveButton} onPress={handleSave} disabled={saving}>
                    <Text style={styles.saveText}>{saving ? "Saving..." : "Save preferences"}</Text>
                </Pressable>
            </ScrollView>

            <Modal visible={showSearch} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowSearch(false)}>
                <SafeAreaView style={styles.modal}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.sectionTitle}>Select an ingredient</Text>
                        <Pressable onPress={() => setShowSearch(false)}>
                            <MaterialCommunityIcons name="close" size={26} color="#254B36" />
                        </Pressable>
                    </View>

                    <IngredientSearch onSelect={ingredient => {
                        addAllergy(ingredient);
                        setShowSearch(false);
                    }} />
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F4F7F2" },
    content: { padding: 20, gap: 18, paddingBottom: 40 },
    title: { fontSize: 32, fontWeight: "800", color: "#254B36" },
    subtitle: { fontSize: 15, color: "#78877C" },
    section: { backgroundColor: "#FFFFFF", padding: 18, borderRadius: 20, gap: 14 },
    sectionHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
    sectionTitle: { fontSize: 20, fontWeight: "700", color: "#254B36" },
    description: { fontSize: 14, color: "#78877C" },
    allergies: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    allergyTag: { backgroundColor: "#F8E5E3", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6 },
    allergyText: { color: "#A3453D", fontWeight: "500" },
    addButton: { backgroundColor: "#E2EEE3", padding: 12, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    addText: { color: "#397D54", fontWeight: "600", fontSize: 15 },
    dietOption: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 13, borderRadius: 12 },
    selectedDiet: { backgroundColor: "#E2EEE3" },
    dietText: { fontSize: 16, color: "#254B36" },
    frequencyOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    frequencyOption: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, borderColor: "#D8E2D9", alignItems: "center", justifyContent: "center" },
    selectedFrequencyOption: { backgroundColor: "#397D54", borderColor: "#397D54" },
    frequencyOptionText: { color: "#254B36", fontWeight: "700" },
    selectedFrequencyOptionText: { color: "#FFFFFF" },
    clearMealsOption: { alignSelf: "flex-start", paddingVertical: 6 },
    clearMealsOptionText: { color: "#397D54", fontWeight: "700" },
    saveButton: { backgroundColor: "#254B36", padding: 18, borderRadius: 16, alignItems: "center" },
    saveText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
    modal: { flex: 1, backgroundColor: "#FFFFFF", padding: 20 },
    modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }
});