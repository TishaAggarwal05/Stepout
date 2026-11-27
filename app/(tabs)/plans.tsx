import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { Place, useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

function localDateKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isValidDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export default function PlansScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    wishlist,
    itineraries,
    journal,
    addToItinerary,
    removeFromItinerary,
    moveItineraryPlace,
    toggleWishlist,
  } = useStepOut();
  const [date, setDate] = useState(localDateKey);
  const validDate = isValidDateKey(date);
  const day = itineraries.find((item) => item.date === date);
  const plannedIds = new Set(day?.places.map((place) => place.id) ?? []);
  const openPlace = (place: Place) =>
    router.push({ pathname: '/place/[id]', params: { id: place.id } });

  return (
    <Screen contentContainerStyle={styles.container}>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>YOUR NEXT LITTLE ADVENTURE</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>Wishlist &{'\n'}daily plan.</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Save places for later, then shape them into a day that feels like yours.
      </Text>

      <View style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.dateLabelRow}>
          <Feather name="calendar" size={17} color={colors.primary} />
          <Text style={[styles.dateLabel, { color: colors.foreground }]}>Plan a day</Text>
        </View>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="none"
          accessibilityLabel="Itinerary date, format year-month-day"
          style={[styles.dateInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
        />
        {!validDate ? (
          <Text style={[styles.dateError, { color: colors.destructive }]}>Enter a real date in YYYY-MM-DD format.</Text>
        ) : null}
      </View>

      <View style={styles.sectionHeading}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Your itinerary</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>
            {day?.places.length ?? 0} stop{day?.places.length === 1 ? '' : 's'} · in your chosen order
          </Text>
        </View>
      </View>
      {!validDate ? null : day?.places.length ? (
        <View style={styles.itineraryList}>
          {day.places.map((place, index) => (
            <View key={place.id} style={[styles.itineraryRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.stopNumber, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.stopNumberText, { color: colors.foreground }]}>{index + 1}</Text>
              </View>
              <Pressable onPress={() => openPlace(place)} style={styles.placeSummary}>
                <Text style={[styles.placeName, { color: colors.foreground }]} numberOfLines={1}>{place.name}</Text>
                <Text style={[styles.placeCategory, { color: colors.mutedForeground }]}>{place.category} · {place.distance}</Text>
              </Pressable>
              <View style={styles.rowActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${place.name} earlier`}
                  disabled={index === 0}
                  onPress={() => { void moveItineraryPlace(date, place.id, -1); }}
                  style={styles.iconButton}
                >
                  <Feather name="chevron-up" size={18} color={index === 0 ? colors.border : colors.foreground} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${place.name} later`}
                  disabled={index === day.places.length - 1}
                  onPress={() => { void moveItineraryPlace(date, place.id, 1); }}
                  style={styles.iconButton}
                >
                  <Feather name="chevron-down" size={18} color={index === day.places.length - 1 ? colors.border : colors.foreground} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${place.name} from itinerary`}
                  onPress={() => { void removeFromItinerary(date, place.id); }}
                  style={styles.iconButton}
                >
                  <Feather name="x" size={17} color={colors.destructive} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="map" size={22} color={colors.primary} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>A day with room to wander</Text>
          <Text style={[styles.emptyCopy, { color: colors.mutedForeground }]}>Add a place from your wishlist below.</Text>
        </View>
      )}

      <View style={styles.sectionHeading}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Wishlist</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>Places you want to explore later</Text>
        </View>
        <View style={[styles.count, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.foreground }]}>{wishlist.length}</Text>
        </View>
      </View>
      {wishlist.length ? wishlist.map((place) => {
        const alreadyPlanned = plannedIds.has(place.id);
        return (
          <View key={place.id}>
            <PlaceCard
              place={place}
              onPress={() => openPlace(place)}
              isSaved
              onToggleSaved={() => { void toggleWishlist(place); }}
            />
            <Pressable
              disabled={!validDate || alreadyPlanned}
              onPress={() => { void addToItinerary(date, place); }}
              style={[styles.addButton, { backgroundColor: colors.secondary, opacity: !validDate || alreadyPlanned ? 0.6 : 1 }]}
            >
              <Feather name={alreadyPlanned ? 'check' : 'plus'} size={15} color={colors.foreground} />
              <Text style={[styles.addButtonText, { color: colors.foreground }]}>{alreadyPlanned ? 'Already in this day' : 'Add to this day'}</Text>
            </Pressable>
          </View>
        );
      }) : (
        <Text style={[styles.emptyInline, { color: colors.mutedForeground }]}>Tap the bookmark on any place to keep it here.</Text>
      )}

    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 28 },
  eyebrow: { fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  title: { fontSize: 35, lineHeight: 39, letterSpacing: -1, fontWeight: '800', marginTop: 14 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 22 },
  dateCard: { borderWidth: 1, borderRadius: 20, padding: 15 },
  dateLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateLabel: { fontSize: 14, fontWeight: '800' },
  dateInput: { height: 45, borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, marginTop: 12, fontSize: 14, fontWeight: '700' },
  dateError: { fontSize: 11, marginTop: 7 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, marginBottom: 13 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  sectionSubtitle: { fontSize: 12, marginTop: 4 },
  itineraryList: { gap: 9 },
  itineraryRow: { minHeight: 70, borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center' },
  stopNumber: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  stopNumberText: { fontSize: 13, fontWeight: '800' },
  placeSummary: { flex: 1, paddingHorizontal: 10 },
  placeName: { fontSize: 13, fontWeight: '800' },
  placeCategory: { fontSize: 10, marginTop: 4 },
  rowActions: { flexDirection: 'row' },
  iconButton: { width: 30, height: 36, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1, borderRadius: 19, padding: 19, alignItems: 'center' },
  emptyTitle: { fontSize: 14, fontWeight: '800', marginTop: 10 },
  emptyCopy: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 5 },
  count: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 14, fontWeight: '800' },
  addButton: { alignSelf: 'flex-end', minHeight: 36, borderRadius: 12, paddingHorizontal: 12, marginTop: -4, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 5 },
  addButtonText: { fontSize: 11, fontWeight: '800' },
  emptyInline: { fontSize: 12, lineHeight: 18, marginBottom: 6 },
});
