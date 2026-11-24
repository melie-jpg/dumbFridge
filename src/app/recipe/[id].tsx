import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

const RECIPES: Record<string, { name: string; description: string; ingredients: string[]; steps: string[] }> = {
  '1': {
    name: 'Gâteau au chocolat',
    description: 'Un délicieux gâteau fondant au chocolat, parfait pour toutes les occasions.',
    ingredients: ['200g chocolat noir', '150g beurre', '3 œufs', '100g sucre', '50g farine'],
    steps: [
      'Préchauffer le four à 180°C.',
      'Faire fondre le chocolat et le beurre au bain-marie.',
      'Mélanger les œufs et le sucre jusqu\'à blanchiment.',
      'Incorporer la farine tamisée.',
      'Verser dans un moule et cuire 25 min.',
    ],
  },
  '2': {
    name: 'Pasta Carbonara',
    description: 'La vraie recette romaine : sans crème fraîche, juste des œufs et du pecorino.',
    ingredients: ['400g spaghetti', '200g guanciale', '4 jaunes d\'œuf', '100g pecorino', 'Poivre noir'],
    steps: [
      'Cuire les pâtes al dente dans de l\'eau salée.',
      'Faire revenir le guanciale sans matière grasse.',
      'Mélanger les jaunes avec le pecorino et du poivre.',
      'Hors du feu, mélanger pâtes + guanciale + sauce.',
      'Servir immédiatement.',
    ],
  },
  '3': {
    name: 'Salade César',
    description: 'Une salade fraîche et croquante avec une sauce crémeuse maison.',
    ingredients: ['1 laitue romaine', '100g parmesan', 'Croûtons', '2 filets anchois', 'Sauce César'],
    steps: [
      'Laver et essorer la laitue.',
      'Préparer la sauce César avec anchois, ail et citron.',
      'Toaster les croûtons à la poêle.',
      'Mélanger tous les ingrédients.',
      'Parsemer de parmesan râpé.',
    ],
  },
};

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const recipe = RECIPES[id as string];

  if (!recipe) {
    return (
      <View style={styles.errorContainer}>
        {/* Errors */}
        <Text style={styles.errorEmoji}>🤷</Text>
        <Text style={styles.errorText}>Recette introuvable</Text>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>{"<-- Retour"}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{recipe.name}</Text>
        <Text style={styles.description}>{recipe.description}</Text>
      </View>

      {/* Ingredients */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Ingrédients</Text>
        <View style={styles.card}>
          {recipe.ingredients.map((ingredient, i) => (
            <View key={i} style={[styles.listItem, i < recipe.ingredients.length - 1 && styles.listItemBorder]}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.listText}>{ingredient}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Steps */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Préparation</Text>
        {recipe.steps.map((step, i) => (
          <View key={i} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: '#6B7280',
    lineHeight: 22,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  listItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  bullet: {
    fontSize: 18,
    color: '#4F8A5B',
    marginRight: 10,
    fontWeight: '700',
  },
  listText: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4F8A5B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  stepNumberText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  stepText: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
    lineHeight: 22,
    paddingTop: 4,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 20,
  },
  errorEmoji: {
    fontSize: 60,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#4F8A5B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
