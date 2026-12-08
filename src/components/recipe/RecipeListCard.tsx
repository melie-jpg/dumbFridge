import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

// Props attendues par la carte réutilisable (pour une catégorie ou une recette)
type RecipeListCardProps = {
    title: string; // Titre affiché sur la carte
    imageUrl: string; // URL de la miniature à afficher à gauche
    subtitle?: string; // Sous-titre optionnel (ex: description courte de la catégorie)
    onPress: () => void; // Action exécutée lors du clic sur la carte
};

/**
 * Carte générique utilisée dans recipeList pour afficher soit une catégorie, soit une recette.
 */
export function RecipeListCard({ title, imageUrl, subtitle, onPress }: RecipeListCardProps) {
    return (
        // Pressable gère le clic et applique un retour visuel quand le doigt appuie
        <Pressable
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={onPress}
        >
            {/* Miniature chargée depuis l'URL fournie par TheMealDB */}
            <Image source={{ uri: imageUrl }} style={styles.thumbnail} />

            {/* Bloc central contenant le titre et le sous-titre éventuel */}
            <View style={styles.content}>
                <Text style={styles.title} numberOfLines={2}>
                    {title}
                </Text>
                {/* Affiche le sous-titre uniquement s'il est fourni */}
                {subtitle ? (
                    <Text style={styles.subtitle} numberOfLines={2}>
                        {subtitle}
                    </Text>
                ) : null}
            </View>

            {/* Flèche discrète indiquant que la carte est cliquable */}
            <Text style={styles.arrow}>›</Text>
        </Pressable>
    );
}

// Styles de la carte, alignés avec la charte visuelle du projet
const styles = StyleSheet.create({
    card: {
        flexDirection: "row", // Dispose l'image, le texte et la flèche sur une ligne
        alignItems: "center", // Centre verticalement les éléments
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 12,
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3, // Ombre portée sur Android
    },
    cardPressed: {
        opacity: 0.75, // Légère transparence au toucher
        transform: [{ scale: 0.98 }], // Léger effet d'enfoncement au toucher
    },
    thumbnail: {
        width: 64,
        height: 64,
        borderRadius: 12,
        backgroundColor: "#F3F4F6", // Fond gris clair pendant le chargement de l'image
        marginRight: 14,
    },
    content: {
        flex: 1, // Prend tout l'espace horizontal disponible entre l'image et la flèche
    },
    title: {
        fontSize: 16,
        fontWeight: "700",
        color: "#1A1A2E",
    },
    subtitle: {
        fontSize: 13,
        color: "#6B7280",
        marginTop: 4,
    },
    arrow: {
        fontSize: 24,
        color: "#D1D5DB",
        marginLeft: 8,
    },
});
