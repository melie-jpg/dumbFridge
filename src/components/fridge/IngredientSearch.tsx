import { getIngredients } from "@/services/ingredientApi";
import { Ingredient } from "@/types/Ingredient";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type IngredientSearchProps = {
    onSelect: (ingredient: Ingredient) => void;
};

export default function IngredientSearch({ onSelect }: IngredientSearchProps) {
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getIngredients()
            .then(setIngredients)
            .catch(() => setError("Failed to load ingredients"))
            .finally(() => setLoading(false));
    }, []);

    const filteredIngredients = ingredients.filter(ingredient => ingredient.strIngredient.toLowerCase().includes(search.toLowerCase()));

    return (
        <View style={styles.container}>
            <TextInput style={styles.input} placeholder="Search ingredients..." placeholderTextColor="#888" value={search} onChangeText={setSearch} />

            {loading && <ActivityIndicator />}
            {!!error && <Text>{error}</Text>}

            <FlatList
                data={filteredIngredients}
                keyExtractor={item => item.idIngredient}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                    <Pressable style={styles.item} onPress={() => onSelect(item)}>
                        {item.strThumb && <Image source={{ uri: item.strThumb }} style={styles.image} />}
                        <Text style={styles.name}>{item.strIngredient}</Text>
                        <Text style={styles.add}>+</Text>
                    </Pressable>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    input: { backgroundColor: "#EEEEEE", padding: 14, borderRadius: 12, marginBottom: 10, color: "#222222" },
    item: { flexDirection: "row", alignItems: "center", padding: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: "#EEEEEE" },
    image: { width: 50, height: 50, resizeMode: "contain" },
    name: { flex: 1, fontSize: 16 },
    add: { fontSize: 25, color: "#31845B" }
});