import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function AuthScreen() {
  const {
    profile,
    baseLocation,
    isReady,
    isFirebaseConfigured,
    authError,
    signIn,
    createAccount,
    resetPassword,
  } = useStepOut();
  const colors = useColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  if (!isReady) return null;
  if (profile) return <Redirect href={baseLocation ? '/(tabs)' : '/setup'} />;

  const submit = async () => {
    if (!email.trim() || !password) {
      setFeedback({ text: 'Enter your email address and password to continue.', isError: true });
      return;
    }
    if (creatingAccount && password.length < 6) {
      setFeedback({ text: 'Choose a password with at least 6 characters.', isError: true });
      return;
    }
    setIsBusy(true);
    setFeedback(null);
    try {
      if (creatingAccount) {
        await createAccount(email, password);
        router.replace('/setup');
      } else {
        await signIn(email, password);
        router.replace('/(tabs)');
      }
    } catch (error) {
      setFeedback({ text: authErrorMessage(error), isError: true });
    } finally {
      setIsBusy(false);
    }
  };

  const requestPasswordReset = async () => {
    if (!email.trim()) {
      setFeedback({ text: 'Enter your email address first, then request a reset link.', isError: true });
      return;
    }
    setIsBusy(true);
    setFeedback(null);
    try {
      await resetPassword(email);
      setFeedback({ text: 'If an account exists for this address, a password reset email has been sent.', isError: false });
    } catch (error) {
      setFeedback({ text: authErrorMessage(error), isError: true });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.brandRow}>
        <Image source={require('@/assets/images/icon.png')} style={styles.icon} />
        <Text style={[styles.brand, { color: colors.foreground }]}>StepOut</Text>
      </View>
      <View style={styles.hero}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>A LITTLE CLOSER TO HOME</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>Go somewhere{'\n'}you haven't been.</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Three nearby places. One small memory at a time.</Text>
      </View>
      <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.formTitle, { color: colors.foreground }]}>
          {creatingAccount ? 'Create your account' : 'Welcome back'}
        </Text>
        <View style={[styles.inputWrap, { borderColor: colors.border }]}>
          <Feather name="mail" size={17} color={colors.mutedForeground} />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email address"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            editable={!isBusy}
            style={[styles.input, { color: colors.foreground }]}
          />
        </View>
        <View style={[styles.inputWrap, { borderColor: colors.border }]}>
          <Feather name="lock" size={17} color={colors.mutedForeground} />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
            autoComplete={creatingAccount ? 'new-password' : 'current-password'}
            textContentType={creatingAccount ? 'newPassword' : 'password'}
            editable={!isBusy}
            onSubmitEditing={submit}
            style={[styles.input, { color: colors.foreground }]}
          />
        </View>
        {feedback ? (
          <Text style={[styles.feedback, { color: feedback.isError ? colors.destructive : colors.primary }]}>
            {feedback.text}
          </Text>
        ) : authError ? (
          <Text style={[styles.feedback, { color: colors.destructive }]}>{authError}</Text>
        ) : null}
        <Pressable
          disabled={isBusy}
          onPress={submit}
          style={({ pressed }) => [styles.button, { backgroundColor: colors.primary, opacity: pressed || isBusy ? 0.75 : 1 }]}
          testID={creatingAccount ? 'create-account' : 'sign-in'}
        >
          {isBusy ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <>
              <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
                {creatingAccount ? 'Create account' : 'Sign in'}
              </Text>
              <Feather name="arrow-right" size={18} color={colors.primaryForeground} />
            </>
          )}
        </Pressable>
        {!creatingAccount ? (
          <Pressable disabled={isBusy} onPress={requestPasswordReset}>
            <Text style={[styles.reset, { color: colors.mutedForeground }]}>Forgot password?</Text>
          </Pressable>
        ) : null}
      </View>
      {!isFirebaseConfigured ? (
        <Text style={[styles.demo, { color: colors.destructive }]}>
          Firebase is not configured. Add the required EXPO_PUBLIC_FIREBASE_* values and enable Email/Password sign-in in Firebase Console.
        </Text>
      ) : null}
      <Pressable
        disabled={isBusy}
        onPress={() => {
          setCreatingAccount((current) => !current);
          setFeedback(null);
        }}
      >
        <Text style={[styles.create, { color: colors.primary }]}>
          {creatingAccount ? 'Already have an account? Sign in' : 'Create an account'}
        </Text>
      </Pressable>
    </Screen>
  );
}

function authErrorMessage(error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : undefined;
  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Email or password is incorrect.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Could not connect to Firebase. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email and password sign-in is disabled in Firebase Console.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

const styles = StyleSheet.create({
  container: { justifyContent: 'flex-start', paddingTop: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 36, height: 36, borderRadius: 11 },
  brand: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4 },
  hero: { marginTop: 32, marginBottom: 24 },
  eyebrow: { fontSize: 10, letterSpacing: 1.8, fontWeight: '800', marginBottom: 15 },
  title: { fontSize: 40, lineHeight: 43, fontWeight: '800', letterSpacing: -1.4 },
  subtitle: { fontSize: 16, lineHeight: 23, marginTop: 17, maxWidth: 280 },
  form: { borderRadius: 27, borderWidth: 1, padding: 18 },
  formTitle: { fontSize: 19, fontWeight: '700', marginBottom: 15 },
  inputWrap: { height: 52, borderWidth: 1, borderRadius: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10, marginBottom: 10 },
  input: { flex: 1, fontSize: 15 },
  button: { height: 53, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  buttonText: { fontSize: 15, fontWeight: '800' },
  reset: { textAlign: 'center', fontSize: 12, fontWeight: '600', marginTop: 15 },
  feedback: { fontSize: 12, lineHeight: 17, marginBottom: 9 },
  demo: { textAlign: 'center', fontSize: 11, lineHeight: 16, marginTop: 12, paddingHorizontal: 24 },
  create: { textAlign: 'center', fontSize: 14, fontWeight: '700', marginTop: 12 },
});