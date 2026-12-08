import FoodCard from "@/components/fridge/FoodCard";
import IngredientSearch from "@/components/fridge/IngredientSearch";
import { useFridge } from "@/context/FridgeContext";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function FridgeScreen() {
    const { foods, addFood } = useFridge();
    const [showSearch, setShowSearch] = useState(false);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>My Fridge</Text>

                <Pressable style={styles.addButton} onPress={() => setShowSearch(true)}>
                    <Text style={styles.addText}>+</Text>
                </Pressable>
            </View>

            <Text style={styles.subtitle}>{foods.length} ingredients in your fridge</Text>

            <FlatList
                data={foods}
                keyExtractor={item => item.ingredient.idIngredient}
                numColumns={2}
                columnWrapperStyle={styles.row}
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 100 }}
                renderItem={({ item }) => <FoodCard food={item} />}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyTitle}>Your fridge is empty</Text>
                        <Text style={styles.subtitle}>Add ingredients to get started.</Text>

                        <Pressable style={styles.addButton} onPress={() => setShowSearch(true)}>
                            <Text style={styles.addText}>Add ingredient</Text>
                        </Pressable>
                    </View>
                }
            />

            <Modal visible={showSearch} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowSearch(false)}>
                <SafeAreaView style={styles.modal}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Add ingredient</Text>
                        <Pressable onPress={() => setShowSearch(false)}>
                            <Text style={styles.close}>✕</Text>
                        </Pressable>
                    </View>

                    <IngredientSearch onSelect={ingredient => {
                        addFood(ingredient);
                        setShowSearch(false);
                    }} />
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16, backgroundColor: "#F5F5F5" },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 15 },
    title: { fontSize: 28, fontWeight: "bold", color: "#222222" },
    subtitle: { color: "#777777", marginBottom: 15 },
    row: { justifyContent: "space-between", marginBottom: 12 },
    addButton: { backgroundColor: "#31845B", borderRadius: 12, padding: 12 },
    addText: { color: "#FFFFFF", fontSize: 18, fontWeight: "bold" },
    empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
    emptyTitle: { fontSize: 22, fontWeight: "bold" },
    modal: { flex: 1, padding: 16, backgroundColor: "#FFFFFF" },
    close: { fontSize: 24 }
});