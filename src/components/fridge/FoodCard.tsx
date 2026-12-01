import { useFridge } from "@/context/FridgeContext";
import { Food } from "@/types/Food";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

type FoodCardProps = {
    food: Food;
};

export default function FoodCard({ food }: FoodCardProps) {
    const { removeFood, updateQuantity } = useFridge();
    const id = food.ingredient.idIngredient;

    return (
        <View style={styles.card}>
            <Pressable style={styles.removeButton} onPress={() => removeFood(id)}>
                <Text style={styles.removeText}>✕</Text>
            </Pressable>

            {food.ingredient.strThumb && <Image source={{ uri: food.ingredient.strThumb }} style={styles.image} />}

            <Text style={styles.name}>{food.ingredient.strIngredient}</Text>

            <View style={styles.quantityContainer}>
                <Pressable style={styles.button} onPress={() => updateQuantity(id, food.quantity - 1)} disabled={food.quantity <= 1}>
                    <Text style={styles.buttonText}>−</Text>
                </Pressable>

                <Text style={styles.quantity}>{food.quantity} {food.unit}</Text>

                <Pressable style={styles.button} onPress={() => updateQuantity(id, food.quantity + 1)}>
                    <Text style={styles.buttonText}>+</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 12, alignItems: "center", width: "48%", gap: 8 },
    image: { width: "100%", height: 100, resizeMode: "contain" },
    name: { fontSize: 16, fontWeight: "bold", color: "#222222", textAlign: "center" },
    quantity: { fontSize: 14, color: "#555555" },
    removeButton: { alignSelf: "flex-end", padding: 4 },
    removeText: { color: "#CC5555", fontSize: 18 },
    quantityContainer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%" },
    button: { backgroundColor: "#E6EFE8", padding: 8, borderRadius: 8 },
    buttonText: { fontSize: 18, color: "#31845B" }
});