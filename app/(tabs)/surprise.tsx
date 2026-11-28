import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { Place, useStepOut } from '@/context/StepOutContext';
import { missionForCategory } from '@/services/adventure';
import { useColors } from '@/hooks/useColors';

type SurpriseMode = 'Personalized' | 'Wildcard';

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function SurpriseScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    coordinates,
    preferences,
    journal,
    wishlist,
    itineraries,
    places,
    isDiscovering,
    locationError,
    requestLocation,
    refreshPlaces,
    toggleWishlist,
    addToItinerary,
  } = useStepOut();
  const [mode, setMode] = useState<SurpriseMode>('Personalized');
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [pick, setPick] = useState<Place | null>(null);
  const [pickReason, setPickReason] = useState('');
  const [roundRestarted, setRoundRestarted] = useState(false);

  useEffect(() => {
    if (!coordinates) void requestLocation();
  }, [coordinates]);
  useEffect(() => {
    if (coordinates) void refreshPlaces();
  }, [coordinates]);

  const savedToday = itineraries.find((item) => item.date === todayKey());
  const alreadyPlanned = Boolean(savedToday?.places.some((place) => place.id === pick?.id));

  const surpriseMe = () => {
    const visited = new Set(journal.map((entry) => entry.id));
    const basePool = places.filter((place) => !visited.has(place.id));
    let candidates = basePool.filter((place) => mode === 'Personalized'
      ? preferences.includes(place.category)
      : !preferences.includes(place.category));
    let reason = mode === 'Personalized'
      ? 'Picked from your interests and nearby places you haven’t visited.'
      : 'A real nearby place outside your selected categories.';

    if (!candidates.length && basePool.length) {
      candidates = basePool;
      reason = mode === 'Wildcard'
        ? 'No unvisited places outside your interests right now; here’s another nearby option.'
        : 'No unvisited places in your selected interests right now; here’s another nearby option.';
    }

    const unseen = candidates.filter((place) => !seenIds.includes(place.id));
    const restarting = !unseen.length && candidates.length > 0;
    const pool = restarting ? candidates : unseen;
    if (!pool.length) {
      setPick(null);
      setRoundRestarted(false);
      return;
    }

    const nearest = [...pool].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 15);
    const selected = nearest[Math.floor(Math.random() * nearest.length)];
    setPick(selected);
    setPickReason(reason);
    setSeenIds((current) => restarting ? [selected.id] : [...current, selected.id]);
    setRoundRestarted(restarting);
  };

  const openPlace = (place: Place) =>
    router.push({ pathname: '/place/[id]', params: { id: place.id } });

  return (
    <Screen contentContainerStyle={styles.container}>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>A LITTLE SERENDIPITY</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>Surprise me.</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Get one real nearby place, then decide where the day takes you.
      </Text>

      <View style={[styles.modeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.modeTitle, { color: colors.foreground }]}>Choose your kind of surprise</Text>
        <View style={styles.modeRow}>
          {(['Personalized', 'Wildcard'] as const).map((option) => {
            const selected = mode === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setMode(option);
                  setPick(null);
                }}
                style={[
                  styles.modeButton,
                  {
                    backgroundColor: selected ? colors.foreground : colors.background,
                    borderColor: selected ? colors.foreground : colors.border,
                  },
                ]}
              >
                <Feather
                  name={option === 'Personalized' ? 'heart' : 'shuffle'}
                  size={15}
                  color={selected ? colors.card : colors.foreground}
                />
                <Text style={[styles.modeText, { color: selected ? colors.card : colors.foreground }]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.modeHint, { color: colors.mutedForeground }]}>
          {mode === 'Personalized'
            ? `Based on ${preferences.length ? preferences.join(', ') : 'your saved interests'}.`
            : 'Looks beyond your selected categories when places are available.'}
        </Text>
      </View>

      {pick ? (
        <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.resultHeading}>
            <View style={[styles.resultIcon, { backgroundColor: pick.accent }]}>
              <Feather name="zap" size={22} color={colors.foreground} />
            </View>
            <View style={styles.resultCopy}>
              <Text style={[styles.resultKicker, { color: colors.primary }]}>
                {roundRestarted ? 'FRESH ROUND' : 'YOUR PICK'}
              </Text>
              <Text style={[styles.resultTitle, { color: colors.foreground }]}>Try somewhere new.</Text>
            </View>
          </View>
          <PlaceCard
            place={pick}
            onPress={() => openPlace(pick)}
            isSaved={wishlist.some((place) => place.id === pick.id)}
            onToggleSaved={() => { void toggleWishlist(pick); }}
            recommendationReason={pickReason}
          />
          <View style={[styles.mission, { backgroundColor: colors.secondary }]}>
            <Feather name="star" size={15} color={colors.primary} />
            <Text style={[styles.missionText, { color: colors.foreground }]}>
              A small idea: {missionForCategory(pick.category)}
            </Text>
          </View>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => { void addToItinerary(todayKey(), pick); }}
              disabled={alreadyPlanned}
              style={[styles.secondaryAction, { backgroundColor: colors.secondary }]}
            >
              <Feather name={alreadyPlanned ? 'check' : 'plus'} size={15} color={colors.foreground} />
              <Text style={[styles.secondaryActionText, { color: colors.foreground }]}>
                {alreadyPlanned ? 'Added to today' : 'Add to today'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => openPlace(pick)}
              style={[styles.secondaryAction, { backgroundColor: colors.secondary }]}
            >
              <Feather name="arrow-up-right" size={15} color={colors.foreground} />
              <Text style={[styles.secondaryActionText, { color: colors.foreground }]}>Let’s go</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {locationError ? (
        <View style={[styles.notice, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.noticeText, { color: colors.foreground }]}>{locationError}</Text>
        </View>
      ) : null}
      {!places.length && !isDiscovering ? (
        <View style={[styles.notice, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.noticeText, { color: colors.foreground }]}>
            Choose a base location and allow discovery to load nearby places first.
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={isDiscovering || !coordinates}
        onPress={surpriseMe}
        style={[styles.surpriseButton, { backgroundColor: colors.primary, opacity: isDiscovering || !coordinates ? 0.6 : 1 }]}
      >
        <Feather name={isDiscovering ? 'loader' : 'shuffle'} size={18} color={colors.primaryForeground} />
        <Text style={[styles.surpriseButtonText, { color: colors.primaryForeground }]}>
          {isDiscovering ? 'Finding places…' : pick ? 'Surprise me again' : 'Surprise me'}
        </Text>
      </Pressable>
      {places.length ? (
        <Text style={[styles.footer, { color: colors.mutedForeground }]}>
          Picks won’t repeat until you’ve seen the available matches. Suggestions use real nearby places; no popularity claims are made.
        </Text>
      ) : coordinates ? (
        <Pressable accessibilityRole="button" onPress={() => { void refreshPlaces(); }} style={styles.retryButton}>
          <Text style={[styles.retryText, { color: colors.primary }]}>Try loading places again</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 28 },
  eyebrow: { fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  title: { fontSize: 35, lineHeight: 40, letterSpacing: -1, fontWeight: '800', marginTop: 14 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 22 },
  modeCard: { borderWidth: 1, borderRadius: 20, padding: 15 },
  modeTitle: { fontSize: 14, fontWeight: '800' },
  modeRow: { flexDirection: 'row', gap: 9, marginTop: 13 },
  modeButton: { minHeight: 40, flex: 1, borderRadius: 13, borderWidth: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
  modeText: { fontSize: 12, fontWeight: '800' },
  modeHint: { fontSize: 11, lineHeight: 16, marginTop: 11 },
  resultCard: { borderWidth: 1, borderRadius: 22, padding: 14, marginTop: 18 },
  resultHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 13 },
  resultIcon: { width: 43, height: 43, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  resultCopy: { flex: 1 },
  resultKicker: { fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  resultTitle: { fontSize: 17, fontWeight: '800', marginTop: 3 },
  mission: { borderRadius: 14, padding: 11, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  missionText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 11 },
  secondaryAction: { flex: 1, minHeight: 39, borderRadius: 13, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  secondaryActionText: { fontSize: 11, fontWeight: '800' },
  notice: { borderRadius: 16, padding: 13, marginTop: 16 },
  noticeText: { fontSize: 12, lineHeight: 18 },
  surpriseButton: { minHeight: 52, borderRadius: 17, marginTop: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 },
  surpriseButtonText: { fontSize: 14, fontWeight: '800' },
  footer: { fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 13, marginBottom: 20 },
  retryButton: { alignSelf: 'center', padding: 12 },
  retryText: { fontSize: 12, fontWeight: '800' },
});
