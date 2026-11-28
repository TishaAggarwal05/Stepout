// Runtime validation coverage for mood-based outing planning.
import { describe, expect, it } from 'vitest';
import type {
  AdventureItinerary,
  AdventureMood,
  AdventureStop,
  Category,
  ItineraryDay,
  Place,
  TravelMode,
} from '@/context/StepOutContext';
import {
  createAdventure,
  recalculateAdventure,
  saveAdventureToItineraries,
} from '@/services/adventure';

const base = { latitude: 28, longitude: 77 };

function place(id: string, category: Category, longitudeOffset: number): Place {
  return {
    id,
    name: id,
    category,
    description: 'Nearby place',
    distance: '1 km',
    distanceKm: 1,
    address: 'Address',
    coordinate: { latitude: base.latitude, longitude: base.longitude + longitudeOffset },
    accent: '#FFFFFF',
  };
}

function options(mood: AdventureMood = 'Foodie', durationMinutes = 60) {
  return {
    mood,
    durationMinutes,
    travelMode: 'Walking' as TravelMode,
    preferences: ['Cafes'] as Category[],
    baseLabel: 'Test base',
  };
}

function adventure(stops: Place[]): AdventureItinerary {
  const itineraryStops: AdventureStop[] = stops.map((stop) => ({
    place: stop,
    distanceFromPreviousKm: 1,
    travelMinutes: 10,
    visitMinutes: 30,
    reason: 'Suggested stop',
    mission: 'Notice a detail.',
  }));
  return {
    id: 'adventure:test',
    createdAt: '2026-01-01T00:00:00.000Z',
    base,
    baseLabel: 'Test base',
    title: 'Foodie day out',
    mood: 'Foodie',
    durationMinutes: 120,
    travelMode: 'Walking',
    stops: itineraryStops,
    totalDistanceKm: 1,
    estimatedMinutes: 40,
    budgetNote: 'Price information unavailable.',
  };
}

describe('adventure planning', () => {
  it('uses nearby candidates, follows the selected mood, and fits the time window', () => {
    const cafe = place('cafe', 'Cafes', 0.001);
    const history = place('history', 'History', 0.002);
    const plan = createAdventure([history, cafe], base, options());

    expect(plan).not.toBeNull();
    expect(plan?.stops[0].place.id).toBe(cafe.id);
    expect(plan?.estimatedMinutes).toBeLessThanOrEqual(60);
    expect(plan?.stops.every((stop) => [cafe.id, history.id].includes(stop.place.id))).toBe(true);
  });

  it('returns no plan when no place fits the requested duration', () => {
    expect(createAdventure([place('cafe', 'Cafes', 0.001)], base, options('Foodie', 20))).toBeNull();
  });

  it('recalculates leg estimates when stops are reordered', () => {
    const first = place('first', 'Cafes', 0.01);
    const second = place('second', 'Cafes', 0.03);
    const plan = createAdventure([first, second], base, options('Foodie', 240));
    expect(plan?.stops).toHaveLength(2);
    if (!plan) return;

    const originalSecondStop = plan.stops.find((stop) => stop.place.id === second.id);
    expect(originalSecondStop).toBeDefined();
    if (!originalSecondStop) return;
    const originalSecondLeg = originalSecondStop.distanceFromPreviousKm;
    const reversed: AdventureItinerary = recalculateAdventure({
      ...plan,
      stops: [...plan.stops].reverse(),
    }, base);

    expect(reversed.stops[0].place.id).toBe(second.id);
    expect(reversed.stops[0].distanceFromPreviousKm).not.toBe(originalSecondLeg);
    expect(reversed.estimatedMinutes).toBeGreaterThan(0);
  });

  it('preserves existing day stops when saving an adventure', () => {
    const date = '2026-04-04';
    const manualPlace = place('manual', 'Nature', 0.001);
    const includedPlace = place('included', 'Cafes', 0.002);
    const newPlace = place('new', 'History', 0.003);
    const days: ItineraryDay[] = [{ date, places: [manualPlace, includedPlace] }];

    const saved = saveAdventureToItineraries(
      days,
      date,
      adventure([includedPlace, newPlace]),
    );

    expect(saved[0].places.map((item) => item.id)).toEqual(['manual', 'included', 'new']);
  });

  it('replaces only generated stops when updating a saved adventure', () => {
    const date = '2026-04-04';
    const manualPlace = place('manual', 'Nature', 0.001);
    const oldStop = place('old', 'Cafes', 0.002);
    const newStop = place('new', 'History', 0.003);
    const days: ItineraryDay[] = [{
      date,
      places: [manualPlace, oldStop],
      adventure: adventure([oldStop]),
    }];

    const updated = saveAdventureToItineraries(days, date, adventure([newStop]));

    expect(updated[0].places.map((item) => item.id)).toEqual(['manual', 'new']);
    expect(updated[0].adventure?.stops.map((stop) => stop.place.id)).toEqual(['new']);
  });

  it('moves an adventure without losing manual day stops', () => {
    const previousDate = '2026-04-04';
    const date = '2026-04-05';
    const previousManualPlace = place('previous-manual', 'Nature', 0.001);
    const oldStop = place('old', 'Cafes', 0.002);
    const currentManualPlace = place('current-manual', 'Shopping', 0.003);
    const newStop = place('new', 'History', 0.004);
    const days: ItineraryDay[] = [
      {
        date: previousDate,
        places: [previousManualPlace, oldStop],
        adventure: adventure([oldStop]),
      },
      { date, places: [currentManualPlace] },
    ];

    const moved = saveAdventureToItineraries(days, date, adventure([newStop]), previousDate);
    const previousDay = moved.find((day) => day.date === previousDate);
    const currentDay = moved.find((day) => day.date === date);

    expect(previousDay?.places.map((item) => item.id)).toEqual(['previous-manual']);
    expect(previousDay?.adventure).toBeUndefined();
    expect(currentDay?.places.map((item) => item.id)).toEqual(['current-manual', 'new']);
  });
});
