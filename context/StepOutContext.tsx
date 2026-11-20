import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import * as Location from 'expo-location';
import {
  Coordinates,
  findNearbyPlaces,
  geocodeLocation,
  getLocationPermissionMessage,
  requestCurrentCoordinates,
} from '@/services/location';

export type Category = 'Cafes' | 'Nature' | 'Art & culture' | 'Shopping' | 'History';

export type Place = {
  id: string;
  name: string;
  category: Category;
  description: string;
  distance: string;
  address: string;
  coordinate: { latitude: number; longitude: number };
  accent: string;
};

export type JournalEntry = Place & {
  visitedAt: string;
  memory: string;
  photoUri?: string;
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
};

type StepOutContextValue = State & {
  isReady: boolean;
  isDiscovering: boolean;
  locationError: string | null;
  requestLocation: () => Promise<boolean>;
  setManualLocation: (query: string) => Promise<void>;
  refreshPlaces: () => Promise<void>;
  places: Place[];
  signIn: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  setBaseLocation: (location: string) => Promise<void>;
  setPreferences: (preferences: Category[]) => Promise<void>;
  completePlace: (place: Place, memory: string, photoUri?: string) => Promise<void>;
};

const STORAGE_KEY = '@stepout/state';
const DEFAULT_STATE: State = {
  profile: null,
  baseLocation: '',
  coordinates: null,
  preferences: ['Cafes', 'Nature', 'Art & culture'],
  journal: [],
};

const StepOutContext = createContext<StepOutContextValue | null>(null);

export function StepOutProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [isReady, setIsReady] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored) {
          const next = { ...DEFAULT_STATE, ...JSON.parse(stored) };
          if (!next.coordinates) next.baseLocation = '';
          setState(next);
        }
      })
      .catch(() => undefined)
      .finally(() => setIsReady(true));
  }, []);

  const persist = async (changes: Partial<State>) => {
    let persistedState: State | undefined;
    setState((current) => {
      persistedState = { ...current, ...changes };
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistedState));
      return persistedState;
    });
    await Promise.resolve();
  };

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
      setPlaces(await findNearbyPlaces(result.coordinates, state.preferences, state.journal.map((entry) => entry.id)));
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
      setPlaces(await findNearbyPlaces(state.coordinates, state.preferences, state.journal.map((entry) => entry.id)));
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Nearby places could not be loaded.');
    } finally {
      setIsDiscovering(false);
    }
  };

  const value = useMemo<StepOutContextValue>(() => ({
    ...state,
    isReady,
    isDiscovering,
    locationError,
    places,
    requestLocation,
    setManualLocation,
    refreshPlaces,
    signIn: async (email) => persist({ profile: { email, displayName: email.split('@')[0] || 'Explorer' } }),
    signOut: async () => persist({ profile: null }),
    setBaseLocation: async (baseLocation) => persist({ baseLocation }),
    setPreferences: async (preferences) => {
      await persist({ preferences });
      if (state.coordinates) {
        setIsDiscovering(true);
        setLocationError(null);
        try {
          setPlaces(await findNearbyPlaces(state.coordinates, preferences, state.journal.map((entry) => entry.id)));
        } catch (error) {
          setLocationError(error instanceof Error ? error.message : 'Nearby places could not be loaded.');
        } finally {
          setIsDiscovering(false);
        }
      }
    },
    completePlace: async (place, memory, photoUri) => {
      if (state.journal.some((entry) => entry.id === place.id)) return;
      await persist({
        journal: [{ ...place, visitedAt: new Date().toISOString(), memory, photoUri }, ...state.journal],
      });
    },
  }), [isDiscovering, isReady, locationError, places, state]);

  return <StepOutContext.Provider value={value}>{children}</StepOutContext.Provider>;
}

export function useStepOut() {
  const value = useContext(StepOutContext);
  if (!value) throw new Error('useStepOut must be used inside StepOutProvider');
  return value;
}