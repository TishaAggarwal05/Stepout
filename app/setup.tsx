import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Category, useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

const categories: { label: Category; icon: keyof typeof Feather.glyphMap }[] = [
  { label: 'Cafes', icon: 'coffee' }, { label: 'Nature', icon: 'wind' }, { label: 'Art & culture', icon: 'aperture' },
  { label: 'Shopping', icon: 'shopping-bag' }, { label: 'History', icon: 'columns' },
];

export default function SetupScreen() {
  const colors = useColors();
  const router = useRouter();
  const {
    baseLocation,
    profile,
    isReady,
    preferences,
    setManualLocation,
    setPreferences,
    requestLocation,
    locationError,
  } = useStepOut();
  const [location, setLocation] = useState(baseLocation);
  const [selected, setSelected] = useState<Category[]>(preferences);
  if (!isReady) return null;
  if (!profile) return <Redirect href="/" />;

  const toggle = (category: Category) => setSelected((current) => current.includes(category) ? current.filter((item) => item !== category) : [...current, category]);
  const save = async () => {
    if (!location.trim()) {
      Alert.alert('Choose a location', 'Enter a neighborhood or city, or use your current location.');
      return;
    }
    try {
      await setManualLocation(location.trim());
    } catch (error) {
      Alert.alert('Location not found', error instanceof Error ? error.message : 'Try a different neighborhood or city.');
      return;
    }
    await setPreferences(selected.length ? selected : ['Cafes']);
    router.replace('/(tabs)');
  };

  const useCurrentLocation = async () => {
    const granted = await requestLocation();
    if (granted) router.replace('/(tabs)');
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.step, { color: colors.primary }]}>01 / 02</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>Tell us where{'\n'}you wander from.</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>We'll keep your recommendations close, personal, and easy to reach.</Text>
      </View>
      <Text style={[styles.label, { color: colors.foreground }]}>BASE LOCATION</Text>
      <View style={[styles.locationInput, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Feather name="map-pin" size={18} color={colors.primary} />
        <TextInput value={location} onChangeText={setLocation} placeholder="Neighborhood or city" placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground }]} />
        <Feather name="edit-3" size={15} color={colors.mutedForeground} />
      </View>
      <Pressable onPress={useCurrentLocation} style={styles.currentLocation}>
        <Feather name="navigation" size={15} color={colors.primary} />
        <Text style={[styles.currentLocationText, { color: colors.primary }]}>Use my current location</Text>
      </Pressable>
      {locationError ? (
        <Text style={[styles.locationError, { color: colors.mutedForeground }]}>{locationError}</Text>
      ) : null}
      <Text style={[styles.label, { color: colors.foreground, marginTop: 28 }]}>WHAT PULLS YOU OUTSIDE?</Text>
      <View style={styles.grid}>
        {categories.map(({ label, icon }) => {
          const active = selected.includes(label);
          return <Pressable key={label} onPress={() => toggle(label)} style={[styles.choice, { backgroundColor: active ? colors.secondary : colors.card, borderColor: active ? colors.primary : colors.border }]}>
            <Feather name={icon} size={19} color={active ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.choiceText, { color: colors.foreground }]}>{label}</Text>
            {active && <Feather name="check" size={15} color={colors.primary} style={styles.check} />}
          </Pressable>;
        })}
      </View>
      <Pressable onPress={save} style={({ pressed }) => [styles.button, { backgroundColor: colors.foreground, opacity: pressed ? 0.82 : 1 }]}><Text style={[styles.buttonText, { color: colors.card }]}>Show me nearby</Text><Feather name="arrow-right" size={18} color={colors.card} /></Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: 25, marginBottom: 40 },
  step: { fontSize: 11, letterSpacing: 1.5, fontWeight: '800', marginBottom: 16 },
  title: { fontSize: 35, lineHeight: 39, fontWeight: '800', letterSpacing: -1.1 },
  subtitle: { fontSize: 15, lineHeight: 22, marginTop: 15, maxWidth: 305 },
  label: { fontSize: 10, letterSpacing: 1.4, fontWeight: '800', marginBottom: 11 },
  locationInput: { height: 57, borderWidth: 1, borderRadius: 17, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 11 },
  input: { flex: 1, fontSize: 15, fontWeight: '600' },
  currentLocation: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12 },
  currentLocationText: { fontSize: 12, fontWeight: '800' },
  locationError: { fontSize: 12, lineHeight: 18, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { borderWidth: 1, borderRadius: 17, paddingHorizontal: 14, height: 52, flexDirection: 'row', alignItems: 'center', gap: 9, minWidth: '46%' },
  choiceText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  check: { marginLeft: 'auto' },
  button: { height: 56, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 42 },
  buttonText: { fontSize: 15, fontWeight: '800' },
});