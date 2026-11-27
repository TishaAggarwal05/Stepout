import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? process.env.FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? process.env.FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  config.apiKey && config.authDomain && config.projectId && config.appId,
);

export const firebaseApp = isFirebaseConfigured
  ? getApps().length ? getApp() : initializeApp(config)
  : null;

type FirebaseAuthDependencies = NonNullable<Parameters<typeof FirebaseAuth.initializeAuth>[1]>;
type FirebasePersistence = NonNullable<FirebaseAuthDependencies['persistence']>;
type ReactNativeFirebaseAuth = typeof FirebaseAuth & {
  getReactNativePersistence: (storage: typeof AsyncStorage) => FirebasePersistence;
};

function isAuthAlreadyInitialized(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'auth/already-initialized';
}

function initializeFirebaseAuth() {
  if (!firebaseApp) return null;
  if (Platform.OS === 'web') return FirebaseAuth.getAuth(firebaseApp);
  try {
    const persistence = (FirebaseAuth as ReactNativeFirebaseAuth).getReactNativePersistence(AsyncStorage);
    return FirebaseAuth.initializeAuth(firebaseApp, { persistence });
  } catch (error) {
    if (isAuthAlreadyInitialized(error)) return FirebaseAuth.getAuth(firebaseApp);
    throw error;
  }
}

export const firebaseAuth = initializeFirebaseAuth();
export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;

export function requireFirebaseAuth() {
  if (firebaseAuth) return firebaseAuth;
  throw new Error(
    'Firebase Authentication is not configured. Add EXPO_PUBLIC_FIREBASE_API_KEY, EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN, EXPO_PUBLIC_FIREBASE_PROJECT_ID, and EXPO_PUBLIC_FIREBASE_APP_ID to your environment.',
  );
}
