import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ExploreMap } from '@/components/ExploreMap';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import {
  AdventureItinerary,
  AdventureMood,
  Category,
  Place,
  TravelMode,
  useStepOut,
} from '@/context/StepOutContext';
import {
  adventureMoods,
  createAdventure,
  recalculateAdventure,
  travelModes,
} from '@/services/adventure';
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

const durationOptions = [60, 120, 240] as const;
const categories: Category[] = ['Cafes', 'Nature', 'Art & culture', 'Shopping', 'History'];

export default function PlansScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    wishlist,
    itineraries,
    journal,
    coordinates,
    baseLocation,
    preferences,
    places,
    isDiscovering,
    locationError,
    requestLocation,
    refreshPlaces,
    addToItinerary,
    removeFromItinerary,
    moveItineraryPlace,
    toggleWishlist,
    saveAdventure,
    removeAdventure,
  } = useStepOut();
  const [date, setDate] = useState(localDateKey);
  const [mood, setMood] = useState<AdventureMood>('Relaxed');
  const [durationMinutes, setDurationMinutes] = useState<number>(120);
  const [travelMode, setTravelMode] = useState<TravelMode>('Walking');
  const [draft, setDraft] = useState<AdventureItinerary | null>(null);
  const [draftSavedDate, setDraftSavedDate] = useState<string | null>(null);
  const [routeVisible, setRouteVisible] = useState(false);
  const [activeStop, setActiveStop] = useState(-1);
  const [message, setMessage] = useState('');
  const validDate = isValidDateKey(date);
  const day = itineraries.find((item) => item.date === date);
  const savedAdventures = itineraries.filter((item) => item.adventure);
  const plannedIds = new Set(day?.places.map((place) => place.id) ?? []);
  const routePlaces = useMemo(() => draft?.stops.map((stop) => stop.place) ?? [], [draft]);
  const openPlace = useCallback((place: Place) => {
    router.push({ pathname: '/place/[id]', params: { id: place.id } });
  }, [router]);

  const updateDraft = (next: AdventureItinerary) => {
    setDraft(next);
    setMessage(next.estimatedMinutes > next.durationMinutes
      ? 'This edited route now exceeds your time window; remove or replace a stop to shorten it.'
      : '');
    if (draftSavedDate && next.estimatedMinutes <= next.durationMinutes) {
      void saveAdventure(draftSavedDate, next).catch((error) => {
        setMessage(error instanceof Error ? `Could not save this update: ${error.message}` : 'Could not save this update.');
      });
    }
  };

  const generate = () => {
    setMessage('');
    if (!coordinates) {
      setMessage('Choose a base location before creating an outing.');
      return;
    }
    const visited = new Set(journal.map((entry) => entry.id));
    const candidates = places.filter((place) => !visited.has(place.id));
    const visitedCategoryCounts = categories.reduce((counts, category) => ({
      ...counts,
      [category]: journal.filter((entry) => entry.category === category).length,
    }), {} as Partial<Record<Category, number>>);
    const next = createAdventure(candidates, coordinates, {
      mood,
      durationMinutes,
      travelMode,
      preferences,
      visitedCategoryCounts,
      baseLabel: baseLocation || 'Selected location',
    });
    if (!next) {
      setDraft(null);
      setDraftSavedDate(null);
      setMessage(candidates.length
        ? 'No nearby stops fit this time window. Try a longer outing or another travel mode.'
        : 'No unvisited places are loaded for this location yet.');
      return;
    }
    setDate(isValidDateKey(date) ? date : localDateKey());
    setDraft(next);
    setDraftSavedDate(null);
    setActiveStop(-1);
    setRouteVisible(false);
  };

  const saveDraft = async () => {
    if (!draft || !validDate) return;
    if (draft.estimatedMinutes > draft.durationMinutes) {
      setMessage('Shorten the stops or adjust their order to fit your selected time window.');
      return;
    }
    try {
      await saveAdventure(date, draft, draftSavedDate ?? undefined);
      setDraftSavedDate(date);
      setMessage(`Saved to your itinerary for ${date}.`);
    } catch (error) {
      setMessage(error instanceof Error ? `Could not save this itinerary: ${error.message}` : 'Could not save this itinerary.');
    }
  };

  const loadSavedAdventure = (savedDate: string, adventure: AdventureItinerary) => {
    setDate(savedDate);
    setDraft(adventure);
    setDraftSavedDate(savedDate);
    setActiveStop(-1);
    setRouteVisible(false);
    setMessage('');
  };

  const changeStop = (index: number, direction: -1 | 1) => {
    if (!draft) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= draft.stops.length) return;
    const stops = [...draft.stops];
    [stops[index], stops[nextIndex]] = [stops[nextIndex], stops[index]];
    updateDraft(recalculateAdventure({ ...draft, stops }, draft.base));
  };

  const removeStop = (placeId: string) => {
    if (!draft) return;
    const next = recalculateAdventure({
      ...draft,
      stops: draft.stops.filter((stop) => stop.place.id !== placeId),
    }, draft.base);
    setDraft(next.stops.length ? next : null);
    setMessage('');
    if (draftSavedDate) {
      const save = next.stops.length
        ? saveAdventure(draftSavedDate, next)
        : removeFromItinerary(draftSavedDate, placeId);
      void save.catch((error) => {
        setMessage(error instanceof Error ? `Could not save this update: ${error.message}` : 'Could not save this update.');
      });
    }
  };

  const replaceStop = (index: number) => {
    if (!draft) return;
    const currentStop = draft.stops[index];
    const usedIds = new Set(draft.stops.map((stop) => stop.place.id));
    const candidates = places
      .filter((place) => !usedIds.has(place.id) && !journal.some((entry) => entry.id === place.id))
      .sort((a, b) => {
        const categoryDifference = Number(b.category === currentStop.place.category) - Number(a.category === currentStop.place.category);
        const distanceDifference = a.distanceKm - b.distanceKm;
        return categoryDifference || distanceDifference;
      });
    const candidate = candidates.find((place) => {
      const stops = [...draft.stops];
      stops[index] = {
        ...currentStop,
        place,
        reason: `A nearby replacement from ${place.category}.`,
      };
      return recalculateAdventure({ ...draft, stops }, draft.base).estimatedMinutes <= draft.durationMinutes;
    });
    if (!candidate) {
      setMessage(candidates.length
        ? 'No other nearby stop fits this time window. Try a longer outing or regenerate.'
        : 'There are no other unvisited nearby places to swap in right now.');
      return;
    }
    const stops = [...draft.stops];
    stops[index] = {
      ...currentStop,
      place: candidate,
      reason: `A nearby replacement${candidate.category === currentStop.place.category ? ` in ${candidate.category}` : ` from ${candidate.category}`}.`,
    };
    updateDraft(recalculateAdventure({ ...draft, stops }, draft.base));
    setMessage('');
  };

  const startAdventure = () => {
    if (!draft?.stops.length) return;
    setActiveStop(0);
    openPlace(draft.stops[0].place);
  };

  const openSaved = (savedDate: string, adventure: AdventureItinerary) => {
    loadSavedAdventure(savedDate, adventure);
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>YOUR NEXT LITTLE ADVENTURE</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>Make a plan.{'\n'}Leave room to wander.</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Tell us how you feel and how much time you have. Suggestions come from real nearby places.
      </Text>

      <View style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.dateLabelRow}>
          <Feather name="calendar" size={17} color={colors.primary} />
          <Text style={[styles.dateLabel, { color: colors.foreground }]}>When are we going?</Text>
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

      <View style={[styles.generator, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.fieldLabel, { color: colors.foreground }]}>What’s the mood?</Text>
        <View style={styles.chipRow}>
          {adventureMoods.map((option) => (
            <ChoiceChip
              key={option}
              label={option}
              selected={mood === option}
              onPress={() => setMood(option)}
            />
          ))}
        </View>

        <Text style={[styles.fieldLabel, { color: colors.foreground }]}>How much time?</Text>
        <View style={styles.chipRow}>
          {durationOptions.map((minutes) => (
            <ChoiceChip
              key={minutes}
              label={minutes === 60 ? 'About 1 hour' : minutes === 120 ? 'About 2 hours' : 'About 4 hours'}
              selected={durationMinutes === minutes}
              onPress={() => setDurationMinutes(minutes)}
            />
          ))}
        </View>

        <Text style={[styles.fieldLabel, { color: colors.foreground }]}>How will you get around?</Text>
        <View style={styles.chipRow}>
          {travelModes.map((option) => (
            <ChoiceChip
              key={option}
              label={option}
              selected={travelMode === option}
              onPress={() => setTravelMode(option)}
            />
          ))}
        </View>

        <Text style={[styles.dataNote, { color: colors.mutedForeground }]}>
          Times and distances are estimates, not turn-by-turn routing. Place data does not include verified prices or opening hours, so these aren’t assumed.
        </Text>
        {locationError ? (
          <Text style={[styles.inlineNotice, { color: colors.destructive }]}>{locationError}</Text>
        ) : null}
        {message ? (
          <Text style={[styles.inlineNotice, { color: colors.primary }]}>{message}</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={isDiscovering}
          onPress={generate}
          style={[styles.generateButton, { backgroundColor: colors.foreground, opacity: isDiscovering ? 0.6 : 1 }]}
        >
          <Feather name={isDiscovering ? 'loader' : 'star'} size={17} color={colors.card} />
          <Text style={[styles.generateText, { color: colors.card }]}>
            {isDiscovering ? 'Finding places…' : draft ? 'Regenerate my plan' : 'Give me a plan'}
          </Text>
        </Pressable>
        {!coordinates ? (
          <Pressable onPress={() => { void requestLocation(); }} style={styles.locationAction}>
            <Text style={[styles.locationActionText, { color: colors.primary }]}>Use current location</Text>
          </Pressable>
        ) : null}
        {coordinates && !places.length && !isDiscovering ? (
          <Pressable onPress={() => { void refreshPlaces(); }} style={styles.locationAction}>
            <Text style={[styles.locationActionText, { color: colors.primary }]}>Load nearby places</Text>
          </Pressable>
        ) : null}
      </View>

      {draft ? (
        <View style={styles.draftSection}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionCopy}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{draft.title}</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>
                {draft.stops.length} stop{draft.stops.length === 1 ? '' : 's'} · about {draft.estimatedMinutes} min · {draft.totalDistanceKm.toFixed(1)} km estimated
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRouteVisible((current) => !current)}
              style={[styles.smallAction, { backgroundColor: colors.secondary }]}
            >
              <Feather name={routeVisible ? 'list' : 'map'} size={15} color={colors.foreground} />
              <Text style={[styles.smallActionText, { color: colors.foreground }]}>{routeVisible ? 'Stops' : 'View route'}</Text>
            </Pressable>
          </View>

          {routeVisible ? (
            <View style={styles.route}>
              <ExploreMap
                base={draft.base}
                places={routePlaces}
                onPressPlace={openPlace}
                showRoute
              />
              <Text style={[styles.mapCaption, { color: colors.mutedForeground }]}>
                Dotted lines show an approximate stop order, not road directions. Tap a marker for place details.
              </Text>
            </View>
          ) : (
            <View style={styles.stopList}>
              {draft.stops.map((stop, index) => (
                <View key={`${draft.id}-${stop.place.id}`} style={[styles.stopCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.stopHeader}>
                    <View style={[styles.stopNumber, { backgroundColor: colors.secondary }]}>
                      <Text style={[styles.stopNumberText, { color: colors.foreground }]}>{index + 1}</Text>
                    </View>
                    <Pressable onPress={() => openPlace(stop.place)} style={styles.stopCopy}>
                      <Text style={[styles.stopName, { color: colors.foreground }]} numberOfLines={1}>{stop.place.name}</Text>
                      <Text style={[styles.stopCategory, { color: colors.mutedForeground }]}>
                        {stop.place.category} · {stop.place.distance} from base
                      </Text>
                    </Pressable>
                    <View style={styles.stopControls}>
                      <IconAction label={`Move ${stop.place.name} earlier`} disabled={index === 0} onPress={() => changeStop(index, -1)} icon="chevron-up" />
                      <IconAction label={`Move ${stop.place.name} later`} disabled={index === draft.stops.length - 1} onPress={() => changeStop(index, 1)} icon="chevron-down" />
                    </View>
                  </View>
                  <Text style={[styles.stopReason, { color: colors.mutedForeground }]}>{stop.reason}</Text>
                  <View style={styles.stopMeta}>
                    <Text style={[styles.stopMetaText, { color: colors.foreground }]}>
                      {stop.travelMinutes} min travel · {stop.distanceFromPreviousKm.toFixed(1)} km
                    </Text>
                    <Text style={[styles.stopMetaText, { color: colors.foreground }]}>~{stop.visitMinutes} min here</Text>
                  </View>
                  <View style={[styles.mission, { backgroundColor: colors.secondary }]}>
                    <Feather name="star" size={14} color={colors.primary} />
                    <Text style={[styles.missionText, { color: colors.foreground }]}>{stop.mission}</Text>
                  </View>
                  <View style={styles.stopActions}>
                    <Pressable onPress={() => replaceStop(index)} style={styles.textAction}>
                      <Feather name="refresh-cw" size={13} color={colors.primary} />
                      <Text style={[styles.textActionText, { color: colors.primary }]}>Replace</Text>
                    </Pressable>
                    <Pressable onPress={() => removeStop(stop.place.id)} style={styles.textAction}>
                      <Feather name="x" size={14} color={colors.destructive} />
                      <Text style={[styles.textActionText, { color: colors.destructive }]}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}

          <Text style={[styles.budgetNote, { color: colors.mutedForeground }]}>{draft.budgetNote}</Text>
          <View style={styles.saveRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => { void saveDraft(); }}
              disabled={!validDate || !draft.stops.length || draft.estimatedMinutes > draft.durationMinutes}
              style={[styles.savePlanButton, { backgroundColor: colors.primary, opacity: !validDate || !draft.stops.length || draft.estimatedMinutes > draft.durationMinutes ? 0.5 : 1 }]}
            >
              <Feather name="save" size={16} color={colors.primaryForeground} />
              <Text style={[styles.savePlanText, { color: colors.primaryForeground }]}>
                {draftSavedDate ? 'Update saved plan' : 'Save itinerary'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={startAdventure}
              disabled={!draft.stops.length}
              style={[styles.startButton, { backgroundColor: colors.secondary, opacity: draft.stops.length ? 1 : 0.5 }]}
            >
              <Feather name="navigation" size={16} color={colors.foreground} />
              <Text style={[styles.startText, { color: colors.foreground }]}>Start</Text>
            </Pressable>
          </View>
          {activeStop >= 0 && activeStop < draft.stops.length ? (
            <View style={[styles.activeStop, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.activeStopText, { color: colors.foreground }]}>
                Adventure started · stop {activeStop + 1} of {draft.stops.length}: {draft.stops[activeStop].place.name}
              </Text>
              {activeStop + 1 < draft.stops.length ? (
                <Pressable onPress={() => {
                  const nextIndex = activeStop + 1;
                  setActiveStop(nextIndex);
                  openPlace(draft.stops[nextIndex].place);
                }}>
                  <Text style={[styles.nextStopText, { color: colors.primary }]}>Next stop</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {savedAdventures.length ? (
        <>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Saved outings</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground }]}>Your generated plans, kept with their itinerary dates.</Text>
            </View>
          </View>
          {savedAdventures.map((item) => {
            const adventure = item.adventure!;
            return (
              <View key={`${item.date}-${adventure.id}`} style={[styles.savedCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Pressable onPress={() => openSaved(item.date, adventure)} style={styles.savedCopy}>
                  <Text style={[styles.savedTitle, { color: colors.foreground }]}>{adventure.title}</Text>
                  <Text style={[styles.savedDetails, { color: colors.mutedForeground }]}>
                    {item.date} · {adventure.stops.length} stops · about {adventure.estimatedMinutes} min
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete saved outing for ${item.date}`}
                  onPress={() => {
                    if (draftSavedDate === item.date) {
                      setDraft(null);
                      setDraftSavedDate(null);
                      setMessage('Saved outing removed; its places remain in the day itinerary.');
                    }
                    void removeAdventure(item.date).catch((error) => {
                      setMessage(error instanceof Error ? `Could not remove this outing: ${error.message}` : 'Could not remove this outing.');
                    });
                  }}
                  style={styles.deleteButton}
                >
                  <Feather name="trash-2" size={16} color={colors.destructive} />
                </Pressable>
              </View>
            );
          })}
        </>
      ) : null}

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

function ChoiceChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.choiceChip,
        {
          backgroundColor: selected ? colors.foreground : colors.background,
          borderColor: selected ? colors.foreground : colors.border,
        },
      ]}
    >
      <Text style={[styles.choiceText, { color: selected ? colors.card : colors.foreground }]}>{label}</Text>
    </Pressable>
  );
}

function IconAction({ label, disabled, onPress, icon }: {
  label: string;
  disabled: boolean;
  onPress: () => void;
  icon: 'chevron-up' | 'chevron-down';
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={styles.iconButton}
    >
      <Feather name={icon} size={18} color={disabled ? colors.border : colors.foreground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 28 },
  eyebrow: { fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  title: { fontSize: 34, lineHeight: 39, letterSpacing: -1, fontWeight: '800', marginTop: 14 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 21 },
  generator: { borderWidth: 1, borderRadius: 22, padding: 15 },
  fieldLabel: { fontSize: 13, fontWeight: '800', marginTop: 14, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choiceChip: { minHeight: 34, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center' },
  choiceText: { fontSize: 11, fontWeight: '700' },
  dataNote: { fontSize: 10, lineHeight: 15, marginTop: 15 },
  inlineNotice: { fontSize: 12, lineHeight: 18, marginTop: 10 },
  generateButton: { minHeight: 49, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14 },
  generateText: { fontSize: 13, fontWeight: '800' },
  locationAction: { alignSelf: 'center', paddingVertical: 11 },
  locationActionText: { fontSize: 11, fontWeight: '800' },
  draftSection: { marginTop: 27 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 27, marginBottom: 13 },
  sectionCopy: { flex: 1, paddingRight: 8 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  sectionSubtitle: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  smallAction: { minHeight: 37, borderRadius: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  smallActionText: { fontSize: 10, fontWeight: '800' },
  route: { gap: 7 },
  mapCaption: { fontSize: 10, lineHeight: 15 },
  stopList: { gap: 10 },
  stopCard: { borderWidth: 1, borderRadius: 19, padding: 12 },
  stopHeader: { flexDirection: 'row', alignItems: 'center' },
  stopNumber: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  stopNumberText: { fontSize: 13, fontWeight: '800' },
  stopCopy: { flex: 1, minWidth: 0, paddingHorizontal: 9 },
  stopName: { fontSize: 13, fontWeight: '800' },
  stopCategory: { fontSize: 10, marginTop: 4 },
  stopControls: { flexDirection: 'row' },
  stopReason: { fontSize: 11, lineHeight: 16, marginTop: 9 },
  stopMeta: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, marginTop: 8, marginBottom: 9 },
  stopMetaText: { fontSize: 10, fontWeight: '700' },
  mission: { borderRadius: 12, padding: 9, flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  missionText: { flex: 1, fontSize: 10, lineHeight: 15 },
  stopActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 13, marginTop: 7 },
  textAction: { minHeight: 31, flexDirection: 'row', alignItems: 'center', gap: 4 },
  textActionText: { fontSize: 10, fontWeight: '800' },
  budgetNote: { fontSize: 10, lineHeight: 15, marginTop: 10 },
  saveRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  savePlanButton: { flex: 1, minHeight: 47, borderRadius: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
  savePlanText: { fontSize: 12, fontWeight: '800' },
  startButton: { minWidth: 84, minHeight: 47, borderRadius: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  startText: { fontSize: 12, fontWeight: '800' },
  activeStop: { borderRadius: 13, padding: 11, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  activeStopText: { flex: 1, fontSize: 10, lineHeight: 15, fontWeight: '700' },
  nextStopText: { fontSize: 10, fontWeight: '800' },
  savedCard: { minHeight: 67, borderWidth: 1, borderRadius: 17, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 9 },
  savedCopy: { flex: 1, paddingVertical: 10 },
  savedTitle: { fontSize: 13, fontWeight: '800' },
  savedDetails: { fontSize: 10, marginTop: 4 },
  deleteButton: { width: 38, height: 42, justifyContent: 'center', alignItems: 'center' },
  dateCard: { borderWidth: 1, borderRadius: 20, padding: 15, marginBottom: 16 },
  dateLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateLabel: { fontSize: 14, fontWeight: '800' },
  dateInput: { height: 45, borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, marginTop: 12, fontSize: 14, fontWeight: '700' },
  dateError: { fontSize: 11, marginTop: 7 },
  itineraryList: { gap: 9 },
  itineraryRow: { minHeight: 70, borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center' },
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
