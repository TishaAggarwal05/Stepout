import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { ExploreMap } from '@/components/ExploreMap';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function ExploreScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    profile,
    baseLocation,
    coordinates,
    preferences,
    journal,
    places,
    isDiscovering,
    locationError,
    requestLocation,
    refreshPlaces,
  } = useStepOut();
  useEffect(() => {
    if (!coordinates) {
      void requestLocation();
    }
  }, [coordinates]);
  useEffect(() => {
    if (coordinates) void refreshPlaces();
  }, [coordinates, journal, preferences]);
  const recommendations = useMemo(
    () =>
      places.filter(
        (place) =>
          preferences.includes(place.category) &&
          !journal.some((entry) => entry.id === place.id),
      ).slice(0, 3),
    [journal, places, preferences],
  );

  const openPlace = (id: string) =>
    router.push({ pathname: '/place/[id]', params: { id } });

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            GOOD MORNING, {profile?.displayName?.toUpperCase() ?? 'EXPLORER'}
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Step out, {profile?.displayName ?? 'explorer'}.
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/setup')}
          style={[styles.settings, { backgroundColor: colors.secondary }]}
        >
          <Feather name="sliders" size={18} color={colors.foreground} />
        </Pressable>
      </View>
      <View
        style={[
          styles.locationPill,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Feather name="map-pin" size={14} color={colors.primary} />
        <Text style={[styles.locationText, { color: colors.foreground }]}>
          {baseLocation || 'Choose a base location'}
        </Text>
        <Text style={[styles.locationHint, { color: colors.mutedForeground }]}>
          BASE
        </Text>
      </View>
      <ExploreMap
        base={coordinates}
        places={recommendations}
        onPressPlace={(place) => openPlace(place.id)}
      />
      {isDiscovering ? (
        <Text style={[styles.status, { color: colors.mutedForeground }]}>
          Finding real places near you…
        </Text>
      ) : null}
      {locationError ? (
        <View style={[styles.error, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.errorText, { color: colors.foreground }]}>{locationError}</Text>
          <Pressable onPress={() => router.push('/setup')}>
            <Text style={[styles.errorAction, { color: colors.primary }]}>Choose location</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.sectionRow}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Your next three
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Picked for your kind of curious.
          </Text>
        </View>
        <View style={[styles.count, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.foreground }]}>
            {recommendations.length}
          </Text>
        </View>
      </View>
      {recommendations.length ? (
        recommendations.map((place) => (
          <PlaceCard key={place.id} place={place} onPress={() => openPlace(place.id)} />
        ))
      ) : (
        <View
          style={[
            styles.empty,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="sun" size={24} color={colors.primary} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            {places.length === 0 ? 'No nearby places found.' : "You've explored this pocket."}
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            {places.length === 0
              ? 'Try a nearby location or change your preferences.'
              : 'Change your preferences to uncover somewhere new.'}
          </Text>
        </View>
      )}
      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        <Feather name="zap" size={11} /> Every visit unlocks a fresh set of places.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 28 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: { fontSize: 10, letterSpacing: 1.5, fontWeight: '800' },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: 7,
  },
  settings: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
    marginBottom: 20,
  },
  locationText: { fontSize: 11, fontWeight: '700' },
  locationHint: { fontSize: 9, letterSpacing: 1, fontWeight: '800', marginLeft: 3 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 15,
  },
  sectionTitle: { fontSize: 21, fontWeight: '800' },
  sectionSub: { fontSize: 12, marginTop: 4 },
  count: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontSize: 15, fontWeight: '800' },
  empty: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 23,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 12 },
  emptyText: { textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 5 },
  footer: { fontSize: 11, textAlign: 'center', marginTop: 17 },
  status: { fontSize: 12, textAlign: 'center', marginTop: 10 },
  error: { borderRadius: 16, padding: 12, marginTop: 10, gap: 5 },
  errorText: { fontSize: 12, lineHeight: 18 },
  errorAction: { fontSize: 12, fontWeight: '800' },
});
