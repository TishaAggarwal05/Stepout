import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Place } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export function PlaceCard({
  place,
  onPress,
  compact = false,
  isSaved,
  onToggleSaved,
}: {
  place: Place;
  onPress: () => void;
  compact?: boolean;
  isSaved?: boolean;
  onToggleSaved?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, compact && styles.compact]}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.content, { opacity: pressed ? 0.86 : 1 }]}>
        <View style={[styles.art, { backgroundColor: place.accent }]}>
          <Feather name={place.category === 'Nature' ? 'wind' : place.category === 'Cafes' ? 'coffee' : place.category === 'History' ? 'columns' : place.category === 'Shopping' ? 'shopping-bag' : 'aperture'} size={26} color={colors.foreground} />
        </View>
        <View style={styles.copy}>
          <View style={styles.row}>
            <Text style={[styles.category, { color: colors.primary }]}>{place.category.toUpperCase()}</Text>
            <Text style={[styles.distance, { color: colors.mutedForeground }]}>{place.distance}</Text>
          </View>
          <Text style={[styles.name, { color: colors.foreground }]}>{place.name}</Text>
          <Text style={[styles.description, { color: colors.mutedForeground }]} numberOfLines={compact ? 1 : 2}>{place.description}</Text>
        </View>
        {!onToggleSaved ? <Feather name="arrow-up-right" size={18} color={colors.mutedForeground} style={styles.arrow} /> : null}
      </Pressable>
      {onToggleSaved ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isSaved ? `Remove ${place.name} from wishlist` : `Save ${place.name} to wishlist`}
          onPress={onToggleSaved}
          style={styles.saveButton}
        >
          <Feather name="bookmark" size={18} color={isSaved ? colors.primary : colors.mutedForeground} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  compact: { padding: 9, borderRadius: 18 },
  art: { width: 64, height: 74, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, marginLeft: 13, marginRight: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  distance: { fontSize: 11, fontWeight: '600' },
  name: { fontSize: 17, fontWeight: '700', marginTop: 4 },
  description: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  arrow: { alignSelf: 'flex-start', marginTop: 4 },
  saveButton: { width: 36, height: 42, alignItems: 'center', justifyContent: 'center' },
});