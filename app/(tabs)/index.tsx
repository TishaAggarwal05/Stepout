import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { ExploreMap } from '@/components/ExploreMap';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { Category, useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

const categoryOptions: Category[] = ['Cafes', 'Nature', 'Art & culture', 'Shopping', 'History'];
const distanceOptions = [1, 3, 5, 10];
const placeLimitOptions = [3, 5, 10, 20] as const;

export default function ExploreScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    profile,
    baseLocation,
    coordinates,
    preferences,
    journal,
    wishlist,
    places,
    isDiscovering,
    locationError,
    requestLocation,
    refreshPlaces,
    toggleWishlist,
  } = useStepOut();
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [distanceFilter, setDistanceFilter] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<Category | null>(null);
  const [placeLimit, setPlaceLimit] = useState<number | null>(3);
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
          !journal.some((entry) => entry.id === place.id) &&
          place.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) &&
          (distanceFilter === null || place.distanceKm <= distanceFilter) &&
          (categoryFilter === null || place.category === categoryFilter),
      ),
    [categoryFilter, distanceFilter, journal, places, preferences, search],
  );
  const visibleRecommendations = recommendations.slice(0, placeLimit ?? recommendations.length);
  const activeFilterCount = [
    distanceFilter !== null,
    categoryFilter !== null,
    placeLimit !== 3,
  ].filter(Boolean).length;

  const openPlace = (id: string) =>
    router.push({ pathname: '/place/[id]', params: { id } });

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.headerCopy}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            GOOD MORNING, {profile?.displayName?.toUpperCase() ?? 'EXPLORER'}
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Step out, {profile?.displayName ?? 'explorer'}.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change base location"
          onPress={() => router.push('/setup')}
          style={[styles.settings, { backgroundColor: colors.secondary }]}
        >
          <Feather name="map-pin" size={15} color={colors.foreground} />
          <Text style={[styles.settingsText, { color: colors.foreground }]}>Change base location</Text>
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
      <View style={[styles.searchRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="search" size={17} color={colors.mutedForeground} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search places by name"
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel="Search places by name"
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.foreground }]}
        />
        {search ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear place search"
            onPress={() => setSearch('')}
            style={styles.clearSearch}
          >
            <Feather name="x" size={17} color={colors.mutedForeground} />
          </Pressable>
        ) : null}
        <View style={[styles.searchDivider, { backgroundColor: colors.border }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={filtersOpen ? 'Hide place filters' : 'Show place filters'}
          accessibilityState={{ expanded: filtersOpen }}
          onPress={() => setFiltersOpen((current) => !current)}
          style={styles.filterToggle}
        >
          <Feather name="sliders" size={16} color={activeFilterCount ? colors.primary : colors.foreground} />
          <Text style={[styles.filterToggleText, { color: activeFilterCount ? colors.primary : colors.foreground }]}>
            Filter{activeFilterCount ? ` ${activeFilterCount}` : ''}
          </Text>
        </Pressable>
      </View>
      {filtersOpen ? (
        <View style={[styles.filterPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.filterTitleRow}>
            <Text style={[styles.filterTitle, { color: colors.foreground }]}>Filter places</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setDistanceFilter(null);
                setCategoryFilter(null);
                setPlaceLimit(3);
              }}
            >
              <Text style={[styles.clearFilters, { color: colors.primary }]}>Clear all</Text>
            </Pressable>
          </View>
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>DISTANCE</Text>
          <View style={styles.chipRow}>
            <FilterChip label="Any" selected={distanceFilter === null} onPress={() => setDistanceFilter(null)} />
            {distanceOptions.map((distance) => (
              <FilterChip
                key={distance}
                label={`${distance} km`}
                selected={distanceFilter === distance}
                onPress={() => setDistanceFilter(distance)}
              />
            ))}
          </View>
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>CATEGORY</Text>
          <View style={styles.chipRow}>
            <FilterChip label="All" selected={categoryFilter === null} onPress={() => setCategoryFilter(null)} />
            {categoryOptions.filter((category) => preferences.includes(category)).map((category) => (
              <FilterChip
                key={category}
                label={category}
                selected={categoryFilter === category}
                onPress={() => setCategoryFilter(categoryFilter === category ? null : category)}
              />
            ))}
          </View>
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>SHOW PLACES</Text>
          <View style={styles.chipRow}>
            {placeLimitOptions.map((limit) => (
              <FilterChip
                key={limit}
                label={`${limit}`}
                selected={placeLimit === limit}
                onPress={() => setPlaceLimit(limit)}
              />
            ))}
            <FilterChip label="All" selected={placeLimit === null} onPress={() => setPlaceLimit(null)} />
          </View>
        </View>
      ) : null}
      <ExploreMap
        base={coordinates}
        places={visibleRecommendations}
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
            Nearby places
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Showing {visibleRecommendations.length} of {recommendations.length} matching places.
          </Text>
        </View>
        <View style={[styles.count, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.foreground }]}>
            {visibleRecommendations.length}
          </Text>
        </View>
      </View>
      {visibleRecommendations.length ? (
        visibleRecommendations.map((place) => (
          <PlaceCard
            key={place.id}
            place={place}
            onPress={() => openPlace(place.id)}
            isSaved={wishlist.some((item) => item.id === place.id)}
            onToggleSaved={() => { void toggleWishlist(place); }}
          />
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
            {places.length === 0 ? 'No nearby places found.' : 'No places match these filters.'}
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            {places.length === 0
              ? 'Try a nearby location or change your preferences.'
              : 'Adjust your search or filters to find another match.'}
          </Text>
        </View>
      )}
      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        <Feather name="zap" size={11} /> Every visit unlocks a fresh set of places.
      </Text>
    </Screen>
  );
}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.filterChip,
        {
          backgroundColor: selected ? colors.foreground : colors.background,
          borderColor: selected ? colors.foreground : colors.border,
        },
      ]}
    >
      <Text style={[styles.filterChipText, { color: selected ? colors.card : colors.foreground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 28 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerCopy: { flex: 1, minWidth: 0, marginRight: 8 },
  greeting: { fontSize: 10, letterSpacing: 1.5, fontWeight: '800' },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: 7,
  },
  settings: {
    minHeight: 42,
    maxWidth: 132,
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsText: { fontSize: 10, fontWeight: '800', flexShrink: 1 },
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
  searchRow: { minHeight: 52, borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 15 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 13, paddingVertical: 10 },
  clearSearch: { width: 26, height: 34, alignItems: 'center', justifyContent: 'center' },
  searchDivider: { width: 1, height: 26 },
  filterToggle: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8 },
  filterToggleText: { fontSize: 12, fontWeight: '800' },
  filterPanel: { borderWidth: 1, borderRadius: 19, padding: 14, marginBottom: 16 },
  filterTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  filterTitle: { fontSize: 15, fontWeight: '800' },
  clearFilters: { fontSize: 11, fontWeight: '800' },
  filterLabel: { fontSize: 9, letterSpacing: 1, fontWeight: '800', marginTop: 13, marginBottom: 7 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  filterChip: { minHeight: 32, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center' },
  filterChipText: { fontSize: 11, fontWeight: '700' },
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
