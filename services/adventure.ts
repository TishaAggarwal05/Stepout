import type {
  AdventureItinerary,
  AdventureMood,
  AdventureStop,
  Category,
  ItineraryDay,
  Place,
  TravelMode,
} from '@/context/StepOutContext';
import type { Coordinates } from '@/services/location';
import { distanceInKilometers } from '@/services/distance';

export const adventureMoods: AdventureMood[] = [
  'Relaxed',
  'Curious',
  'Creative',
  'Foodie',
  'Outdoorsy',
  'Historic',
];

export const travelModes: TravelMode[] = ['Walking', 'Cycling', 'Driving'];

const moodCategories: Record<AdventureMood, Category[]> = {
  Relaxed: ['Nature', 'Cafes'],
  Curious: ['Art & culture', 'History', 'Shopping'],
  Creative: ['Art & culture', 'Nature'],
  Foodie: ['Cafes'],
  Outdoorsy: ['Nature'],
  Historic: ['History', 'Art & culture'],
};

const visitEstimates: Record<Category, number> = {
  Cafes: 30,
  Nature: 35,
  'Art & culture': 40,
  Shopping: 30,
  History: 40,
};

const modeSpeeds: Record<TravelMode, number> = {
  Walking: 4.5,
  Cycling: 14,
  Driving: 25,
};

const modeDistanceFactors: Record<TravelMode, number> = {
  Walking: 1.1,
  Cycling: 1.15,
  Driving: 1.35,
};

const missions: Record<Category, string> = {
  Cafes: 'Take a pause and notice one detail in the space you might usually miss.',
  Nature: 'Slow down and find one small detail in the landscape worth remembering.',
  'Art & culture': 'Choose one detail in the surroundings and imagine the story behind it.',
  Shopping: 'Look for something made locally or unlike what you usually choose.',
  History: 'Notice a detail that hints at how this place has changed over time.',
};

export function missionForCategory(category: Category) {
  return missions[category];
}

function travelEstimate(distanceKm: number, mode: TravelMode) {
  const estimatedRoadDistance = distanceKm * modeDistanceFactors[mode];
  return {
    distanceKm: estimatedRoadDistance,
    minutes: Math.max(1, Math.ceil((estimatedRoadDistance / modeSpeeds[mode]) * 60)),
  };
}

function reasonForPlace(place: Place, mood: AdventureMood, preferences: Category[], usedCategories: Set<Category>) {
  if (moodCategories[mood].includes(place.category)) return `A good fit for a ${mood.toLowerCase()} outing.`;
  if (preferences.includes(place.category)) return `Matches your ${place.category.toLowerCase()} interest.`;
  if (!usedCategories.has(place.category)) return 'Adds a different kind of stop to your day.';
  return `A nearby ${place.category.toLowerCase()} stop.`;
}

export function createAdventure(
  candidates: Place[],
  base: Coordinates,
  options: {
    mood: AdventureMood;
    durationMinutes: number;
    travelMode: TravelMode;
    preferences: Category[];
    visitedCategoryCounts?: Partial<Record<Category, number>>;
    baseLabel: string;
  },
): AdventureItinerary | null {
  const available = candidates.filter((place) =>
    Number.isFinite(place.distanceKm) &&
    place.distanceKm >= 0 &&
    place.distanceKm <= 10,
  );
  const selected: AdventureStop[] = [];
  const remaining = [...available];
  const usedCategories = new Set<Category>();
  let previous = base;
  let elapsed = 0;
  let totalDistanceKm = 0;

  while (remaining.length && selected.length < 3) {
    const ranked = remaining
      .map((place) => {
        const leg = travelEstimate(distanceInKilometers(previous, place.coordinate), options.travelMode);
        const visitMinutes = visitEstimates[place.category];
        const nextElapsed = elapsed + leg.minutes + visitMinutes;
        const moodScore = moodCategories[options.mood].includes(place.category) ? 5 : 0;
        const preferenceScore = options.preferences.includes(place.category) ? 2 : 0;
        const noveltyScore = (options.visitedCategoryCounts?.[place.category] ?? 0) === 0 ? 1 : 0;
        const diversityScore = usedCategories.has(place.category) ? -1.5 : 1;
        const score = moodScore + preferenceScore + noveltyScore + diversityScore - leg.distanceKm * 0.6;
        return { place, leg, visitMinutes, nextElapsed, score };
      })
      .filter((entry) => entry.nextElapsed <= options.durationMinutes)
      .sort((a, b) => b.score - a.score || a.leg.distanceKm - b.leg.distanceKm);

    const next = ranked[0];
    if (!next) break;

    selected.push({
      place: next.place,
      distanceFromPreviousKm: next.leg.distanceKm,
      travelMinutes: next.leg.minutes,
      visitMinutes: next.visitMinutes,
      reason: reasonForPlace(next.place, options.mood, options.preferences, usedCategories),
      mission: missionForCategory(next.place.category),
    });
    elapsed = next.nextElapsed;
    totalDistanceKm += next.leg.distanceKm;
    usedCategories.add(next.place.category);
    previous = next.place.coordinate;
    remaining.splice(remaining.findIndex((place) => place.id === next.place.id), 1);
  }

  if (!selected.length) return null;

  return {
    id: `adventure:${Date.now()}`,
    createdAt: new Date().toISOString(),
    base,
    baseLabel: options.baseLabel,
    title: `${options.mood} day out`,
    mood: options.mood,
    durationMinutes: options.durationMinutes,
    travelMode: options.travelMode,
    stops: selected,
    totalDistanceKm,
    estimatedMinutes: elapsed,
    budgetNote: 'Price information is not available for these places, so no cost is assumed.',
  };
}

export function recalculateAdventure(
  adventure: AdventureItinerary,
  base: Coordinates,
): AdventureItinerary {
  let previous = base;
  let totalDistanceKm = 0;
  let estimatedMinutes = 0;
  const stops = adventure.stops.map((stop) => {
    const leg = travelEstimate(
      distanceInKilometers(previous, stop.place.coordinate),
      adventure.travelMode,
    );
    totalDistanceKm += leg.distanceKm;
    estimatedMinutes += leg.minutes + stop.visitMinutes;
    previous = stop.place.coordinate;
    return {
      ...stop,
      distanceFromPreviousKm: leg.distanceKm,
      travelMinutes: leg.minutes,
    };
  });
  return { ...adventure, stops, totalDistanceKm, estimatedMinutes };
}

export function saveAdventureToItineraries(
  itineraries: ItineraryDay[],
  date: string,
  adventure: AdventureItinerary,
  previousDate?: string,
): ItineraryDay[] {
  const previousDays = itineraries
    .map((day) => {
      if (!previousDate || previousDate === date || day.date !== previousDate) return day;
      const previousStopIds = new Set(day.adventure?.stops.map((stop) => stop.place.id) ?? []);
      return {
        date: day.date,
        places: day.places.filter((place) => !previousStopIds.has(place.id)),
      };
    })
    .filter((day) => day.places.length > 0 || day.adventure !== undefined);
  const existingDay = previousDays.find((day) => day.date === date);
  const generatedStopIds = new Set(existingDay?.adventure?.stops.map((stop) => stop.place.id) ?? []);
  const preservedPlaces = existingDay?.places.filter((place) => !generatedStopIds.has(place.id)) ?? [];
  const updatedDay: ItineraryDay = {
    date,
    places: [
      ...preservedPlaces,
      ...adventure.stops
        .map((stop) => stop.place)
        .filter((place) => !preservedPlaces.some((existing) => existing.id === place.id)),
    ],
    adventure,
  };
  return existingDay
    ? previousDays.map((day) => day.date === date ? updatedDay : day)
    : [...previousDays, updatedDay];
}
