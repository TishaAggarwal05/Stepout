import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, Redirect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function AuthScreen() {
  const { profile, isReady, signIn } = useStepOut();
  const colors = useColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isReady) return null;
  if (profile) return <Redirect href="/(tabs)" />;

  const submit = async () => {
    if (!email.includes('@') || password.length < 6) {
      Alert.alert('Check your details', 'Use a valid email and a password with at least 6 characters.');
      return;
    }
    await signIn(email);
    router.replace('/setup');
  };

  return (
    <Screen scroll={false} contentContainerStyle={styles.container}>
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
        <Text style={[styles.formTitle, { color: colors.foreground }]}>Start exploring</Text>
        <View style={[styles.inputWrap, { borderColor: colors.border }]}>
          <Feather name="mail" size={17} color={colors.mutedForeground} />
          <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor={colors.mutedForeground} autoCapitalize="none" keyboardType="email-address" style={[styles.input, { color: colors.foreground }]} />
        </View>
        <View style={[styles.inputWrap, { borderColor: colors.border }]}>
          <Feather name="lock" size={17} color={colors.mutedForeground} />
          <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={colors.mutedForeground} secureTextEntry style={[styles.input, { color: colors.foreground }]} />
        </View>
        <Pressable onPress={submit} style={({ pressed }) => [styles.button, { backgroundColor: colors.primary, opacity: pressed ? 0.84 : 1 }]} testID="sign-in">
          <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>Sign in</Text>
          <Feather name="arrow-right" size={18} color={colors.primaryForeground} />
        </Pressable>
        <Pressable onPress={() => Alert.alert('Password reset', 'In production, this will send a Firebase password reset email.')}>
          <Text style={[styles.reset, { color: colors.mutedForeground }]}>Forgot password?</Text>
        </Pressable>
      </View>
      <Text style={[styles.demo, { color: colors.mutedForeground }]}>Demo mode is ready while Firebase is being connected.</Text>
      <Link href="/setup" asChild><Pressable><Text style={[styles.create, { color: colors.primary }]}>Create an account <Feather name="arrow-up-right" size={13} /></Text></Pressable></Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'space-between', paddingTop: 42 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 36, height: 36, borderRadius: 11 },
  brand: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4 },
  hero: { marginTop: 58, marginBottom: 34 },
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
  demo: { textAlign: 'center', fontSize: 11, lineHeight: 16, marginTop: 18, paddingHorizontal: 24 },
  create: { textAlign: 'center', fontSize: 14, fontWeight: '700', marginTop: 18 },
});