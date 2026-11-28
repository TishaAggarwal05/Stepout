import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import * as Location from 'expo-location';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  Coordinates,
  findNearbyPlaces,
  geocodeLocation,
  getLocationPermissionMessage,
  requestCurrentCoordinates,
} from '@/services/location';
import { recalculateAdventure, saveAdventureToItineraries } from '@/services/adventure';
import {
  firebaseAuth,
  isFirebaseConfigured,
  requireFirebaseAuth,
} from '@/services/firebase';

export type Category = 'Cafes' | 'Nature' | 'Art & culture' | 'Shopping' | 'History';
export type PlaceRating = 1 | 2 | 3 | 4 | 5;

export type Place = {
  id: string;
  name: string;
  category: Category;
  description: string;
  distance: string;
  distanceKm: number;
  address: string;
  coordinate: { latitude: number; longitude: number };
  accent: string;
};

export type JournalEntry = Place & {
  visitedAt: string;
  memory: string;
  photoUri?: string;
  reviewRating?: PlaceRating;
};

export type JournalEntryUpdates = {
  memory?: string;
  photoUri?: string | null;
  reviewRating?: PlaceRating | null;
};

export type AdventureMood = 'Relaxed' | 'Curious' | 'Creative' | 'Foodie' | 'Outdoorsy' | 'Historic';
export type TravelMode = 'Walking' | 'Cycling' | 'Driving';

export type AdventureStop = {
  place: Place;
  distanceFromPreviousKm: number;
  travelMinutes: number;
  visitMinutes: number;
  reason: string;
  mission: string;
};

export type AdventureItinerary = {
  id: string;
  createdAt: string;
  base: Coordinates;
  baseLabel: string;
  title: string;
  mood: AdventureMood;
  durationMinutes: number;
  travelMode: TravelMode;
  stops: AdventureStop[];
  totalDistanceKm: number;
  estimatedMinutes: number;
  budgetNote: string;
};

export type ItineraryDay = {
  date: string;
  places: Place[];
  adventure?: AdventureItinerary;
};

type Profile = {
  email: string;
  displayName: string;
};

type State = {
  profile: Profile | null;
  baseLocation: string;
  coordinates: Coordinates | null;
  preferences: Category[];
  journal: JournalEntry[];
  wishlist: Place[];
  itineraries: ItineraryDay[];
};

type StepOutContextValue = State & {
  isReady: boolean;
  isFirebaseConfigured: boolean;
  authError: string | null;
  isDiscovering: boolean;
  locationError: string | null;
  requestLocation: () => Promise<boolean>;
  setManualLocation: (query: string) => Promise<void>;
  refreshPlaces: () => Promise<void>;
  places: Place[];
  signIn: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  setBaseLocation: (location: string) => Promise<void>;
  setPreferences: (preferences: Category[]) => Promise<void>;
  completePlace: (place: Place, memory: string, photoUri?: string, reviewRating?: PlaceRating) => Promise<void>;
  updateJournalEntry: (placeId: string, updates: JournalEntryUpdates) => Promise<void>;
  toggleWishlist: (place: Place) => Promise<void>;
  addToItinerary: (date: string, place: Place) => Promise<void>;
  removeFromItinerary: (date: string, placeId: string) => Promise<void>;
  moveItineraryPlace: (date: string, placeId: string, direction: -1 | 1) => Promise<void>;
  saveAdventure: (date: string, adventure: AdventureItinerary, previousDate?: string) => Promise<void>;
  removeAdventure: (date: string) => Promise<void>;
};

const STORAGE_KEY = '@stepout/state';
const ALL_CATEGORIES: Category[] = ['Cafes', 'Nature', 'Art & culture', 'Shopping', 'History'];
const DEFAULT_STATE: State = {
  profile: null,
  baseLocation: '',
  coordinates: null,
  preferences: ['Cafes', 'Nature', 'Art & culture'],
  journal: [],
  wishlist: [],
  itineraries: [],
};

const StepOutContext = createContext<StepOutContextValue | null>(null);

export function StepOutProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [isStorageReady, setIsStorageReady] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored) {
          const next = { ...DEFAULT_STATE, ...JSON.parse(stored) };
          if (!next.coordinates) next.baseLocation = '';
          setState((current) => ({ ...next, profile: current.profile }));
        }
      })
      .catch(() => undefined)
      .finally(() => setIsStorageReady(true));
  }, []);

  useEffect(() => {
    if (!firebaseAuth) {
      setAuthError(
        'Firebase Authentication is not configured. Add the required EXPO_PUBLIC_FIREBASE_* values to your environment.',
      );
      setIsAuthReady(true);
      return;
    }
    return onAuthStateChanged(
      firebaseAuth,
      (user) => {
        setState((current) => ({
          ...current,
          profile: user
            ? {
                email: user.email ?? '',
                displayName: user.displayName || user.email?.split('@')[0] || 'Explorer',
              }
            : null,
        }));
        setAuthError(null);
        setIsAuthReady(true);
      },
      (error) => {
        setAuthError(error.message);
        setIsAuthReady(true);
      },
    );
  }, []);

  const persist = (changes: Partial<State>) => new Promise<void>((resolve, reject) => {
    setState((current) => {
      const persistedState = { ...current, ...changes };
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistedState)).then(resolve, reject);
      return persistedState;
    });
  });

  const requestLocation = async () => {
    setLocationError(null);
    const shouldContinue = Platform.OS === 'web'
      ? true
      : await new Promise<boolean>((resolve) => {
          Alert.alert('Allow location access?', getLocationPermissionMessage(), [
            { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Continue', onPress: () => resolve(true) },
          ]);
        });
    if (!shouldContinue) return false;
    try {
      const result = await requestCurrentCoordinates();
      if (!result.coordinates) {
        setLocationError(
          result.permission === Location.PermissionStatus.DENIED
            ? 'Location access was denied. Choose a place manually to discover nearby places.'
            : 'We could not retrieve your current location.',
        );
        return false;
      }
      await persist({
        coordinates: result.coordinates,
        baseLocation: 'Current location',
      });
      return true;
    } catch (error) {
      setLocationError(
        error instanceof Error
          ? error.message
          : 'We could not retrieve your current location.',
      );
      return false;
    }
  };

  const setManualLocation = async (query: string) => {
    const result = await geocodeLocation(query);
    await persist({
      coordinates: result.coordinates,
      baseLocation: result.address,
    });
    setLocationError(null);
    setIsDiscovering(true);
    try {
      setPlaces(await findNearbyPlaces(result.coordinates, ALL_CATEGORIES, state.journal.map((entry) => entry.id)));
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Nearby places could not be loaded.');
    } finally {
      setIsDiscovering(false);
    }
  };

  const refreshPlaces = async () => {
    if (!state.coordinates) {
      setLocationError('Choose a location before searching for nearby places.');
      return;
    }
    setIsDiscovering(true);
    setLocationError(null);
    try {
      setPlaces(await findNearbyPlaces(state.coordinates, ALL_CATEGORIES, state.journal.map((entry) => entry.id)));
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Nearby places could not be loaded.');
    } finally {
      setIsDiscovering(false);
    }
  };

  const value = useMemo<StepOutContextValue>(() => ({
    ...state,
    isReady: isStorageReady && isAuthReady,
    isFirebaseConfigured,
    authError,
    isDiscovering,
    locationError,
    places,
    requestLocation,
    setManualLocation,
    refreshPlaces,
    signIn: async (email, password) => {
      setAuthError(null);
      const credential = await signInWithEmailAndPassword(requireFirebaseAuth(), email.trim(), password);
      setState((current) => ({
        ...current,
        profile: {
          email: credential.user.email ?? email.trim(),
          displayName: credential.user.displayName || credential.user.email?.split('@')[0] || 'Explorer',
        },
      }));
    },
    createAccount: async (email, password) => {
      setAuthError(null);
      const credential = await createUserWithEmailAndPassword(requireFirebaseAuth(), email.trim(), password);
      setState((current) => ({
        ...current,
        profile: {
          email: credential.user.email ?? email.trim(),
          displayName: credential.user.displayName || credential.user.email?.split('@')[0] || 'Explorer',
        },
      }));
    },
    resetPassword: async (email) => {
      setAuthError(null);
      await sendPasswordResetEmail(requireFirebaseAuth(), email.trim());
    },
    signOut: async () => {
      await firebaseSignOut(requireFirebaseAuth());
      setState((current) => ({ ...current, profile: null }));
    },
    setBaseLocation: async (baseLocation) => persist({ baseLocation }),
    setPreferences: async (preferences) => {
      await persist({ preferences });
      if (state.coordinates) {
        setIsDiscovering(true);
        setLocationError(null);
        try {
          setPlaces(await findNearbyPlaces(state.coordinates, ALL_CATEGORIES, state.journal.map((entry) => entry.id)));
        } catch (error) {
          setLocationError(error instanceof Error ? error.message : 'Nearby places could not be loaded.');
        } finally {
          setIsDiscovering(false);
        }
      }
    },
    completePlace: async (place, memory, photoUri, reviewRating) => {
      if (state.journal.some((entry) => entry.id === place.id)) return;
      await persist({
        journal: [{ ...place, visitedAt: new Date().toISOString(), memory, photoUri, reviewRating }, ...state.journal],
      });
    },
    updateJournalEntry: async (placeId, updates) => {
      if (!state.journal.some((entry) => entry.id === placeId)) {
        throw new Error('This journal entry could not be found.');
      }
      await persist({
        journal: state.journal.map((entry) => {
          if (entry.id !== placeId) return entry;
          const updatedEntry = { ...entry };
          if (updates.memory !== undefined) updatedEntry.memory = updates.memory;
          if ('photoUri' in updates) updatedEntry.photoUri = updates.photoUri ?? undefined;
          if ('reviewRating' in updates) updatedEntry.reviewRating = updates.reviewRating ?? undefined;
          return updatedEntry;
        }),
      });
    },
    toggleWishlist: async (place) => {
      const isSaved = state.wishlist.some((item) => item.id === place.id);
      await persist({
        wishlist: isSaved
          ? state.wishlist.filter((item) => item.id !== place.id)
          : [place, ...state.wishlist],
      });
    },
    addToItinerary: async (date, place) => {
      const day = state.itineraries.find((item) => item.date === date);
      if (day?.places.some((item) => item.id === place.id)) return;
      const updatedDay: ItineraryDay = {
        date,
        places: [...(day?.places ?? []), place],
        ...(day?.adventure ? { adventure: day.adventure } : {}),
      };
      await persist({
        itineraries: day
          ? state.itineraries.map((item) => item.date === date ? updatedDay : item)
          : [...state.itineraries, updatedDay],
      });
    },
    removeFromItinerary: async (date, placeId) => {
      await persist({
        itineraries: state.itineraries
          .map((day) => {
            if (day.date !== date) return day;
            const places = day.places.filter((place) => place.id !== placeId);
            const adventure = day.adventure
              ? recalculateAdventure({
                  ...day.adventure,
                  stops: day.adventure.stops.filter((stop) => stop.place.id !== placeId),
                }, day.adventure.base)
              : undefined;
            return { date, places, ...(adventure?.stops.length ? { adventure } : {}) };
          })
          .filter((day) => day.date !== date || day.places.length > 0 || day.adventure !== undefined),
      });
    },
    moveItineraryPlace: async (date, placeId, direction) => {
      const day = state.itineraries.find((item) => item.date === date);
      if (!day) return;
      const currentIndex = day.places.findIndex((place) => place.id === placeId);
      const nextIndex = currentIndex + direction;
      if (currentIndex < 0 || nextIndex < 0 || nextIndex >= day.places.length) return;
      const updatedPlaces = [...day.places];
      [updatedPlaces[currentIndex], updatedPlaces[nextIndex]] = [updatedPlaces[nextIndex], updatedPlaces[currentIndex]];
      const adventure = day.adventure
        ? recalculateAdventure({
            ...day.adventure,
            stops: updatedPlaces
              .map((place) => day.adventure!.stops.find((stop) => stop.place.id === place.id))
              .filter((stop): stop is AdventureStop => stop !== undefined),
          }, day.adventure.base)
        : undefined;
      await persist({
        itineraries: state.itineraries.map((item) => item.date === date
          ? { ...item, places: updatedPlaces, ...(adventure ? { adventure } : {}) }
          : item),
      });
    },
    saveAdventure: async (date, adventure, previousDate) => {
      await persist({
        itineraries: saveAdventureToItineraries(state.itineraries, date, adventure, previousDate),
      });
    },
    removeAdventure: async (date) => {
      await persist({
        itineraries: state.itineraries
          .map((day) => {
            if (day.date !== date) return day;
            return { date: day.date, places: day.places };
          })
          .filter((day) => day.date !== date || day.places.length > 0),
      });
    },
  }), [authError, isAuthReady, isDiscovering, isStorageReady, locationError, places, state]);

  return <StepOutContext.Provider value={value}>{children}</StepOutContext.Provider>;
}

export function useStepOut() {
  const value = useContext(StepOutContext);
  if (!value) throw new Error('useStepOut must be used inside StepOutProvider');
  return value;
}