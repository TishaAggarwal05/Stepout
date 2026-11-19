import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const router = useRouter();
  const { completePlace, journal, places } = useStepOut();
  const place = places.find((item) => item.id === id);
  const [memory, setMemory] = useState('');
  const [photoUri, setPhotoUri] = useState<string>();
  if (!place) return null;
  const visited = journal.some((entry) => entry.id === place.id);
  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  };
  const complete = async () => {
    await completePlace(place, memory.trim(), photoUri);
    Alert.alert('Added to your journal', 'Nice. Three new places are waiting for you.', [{ text: 'Keep exploring', onPress: () => router.replace('/(tabs)') }]);
  };
  return <Screen>
    <Pressable onPress={() => router.back()} style={[styles.back, { backgroundColor: colors.card }]}><Feather name="arrow-left" size={18} color={colors.foreground} /><Text style={[styles.backText, { color: colors.foreground }]}>Explore</Text></Pressable>
    <View style={[styles.hero, { backgroundColor: place.accent }]}><Feather name={place.category === 'Nature' ? 'wind' : place.category === 'Cafes' ? 'coffee' : 'aperture'} size={42} color={colors.foreground} /><View style={styles.heroBadge}><Text style={[styles.heroBadgeText, { color: colors.foreground }]}>{place.distance} away</Text></View></View>
    <Text style={[styles.category, { color: colors.primary }]}>{place.category.toUpperCase()}</Text>
    <Text style={[styles.title, { color: colors.foreground }]}>{place.name}</Text>
    <Text style={[styles.description, { color: colors.mutedForeground }]}>{place.description}</Text>
    <View style={[styles.address, { borderColor: colors.border }]}><Feather name="map-pin" size={15} color={colors.primary} /><Text style={[styles.addressText, { color: colors.foreground }]}>{place.address}</Text></View>
    <View style={styles.divider} />
    <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{visited ? 'You already have this one.' : 'Make it a memory'}</Text>
    {visited ? <Text style={[styles.visited, { color: colors.mutedForeground }]}>This place is in your journal. Keep looking around for your next little discovery.</Text> : <>
      <Pressable onPress={pickPhoto} style={[styles.photoPicker, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        {photoUri ? <Image source={{ uri: photoUri }} style={styles.photoPreview} /> : <><Feather name="camera" size={21} color={colors.primary} /><Text style={[styles.photoText, { color: colors.foreground }]}>Add a photo</Text><Text style={[styles.photoHint, { color: colors.mutedForeground }]}>From your camera roll</Text></>}
      </Pressable>
      <TextInput value={memory} onChangeText={setMemory} multiline placeholder="What did you notice?" placeholderTextColor={colors.mutedForeground} style={[styles.memoryInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]} />
      <Pressable onPress={complete} style={({ pressed }) => [styles.complete, { backgroundColor: colors.foreground, opacity: pressed ? 0.82 : 1 }]}><Feather name="check-circle" size={18} color={colors.card} /><Text style={[styles.completeText, { color: colors.card }]}>Mark as visited</Text></Pressable>
    </>}
  </Screen>;
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', borderRadius: 16, paddingVertical: 9, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 17 },
  backText: { fontSize: 12, fontWeight: '800' },
  hero: { height: 178, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 25, position: 'relative' },
  heroBadge: { position: 'absolute', bottom: 14, right: 14, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 13, backgroundColor: 'rgba(255,253,248,0.72)' },
  heroBadgeText: { fontSize: 11, fontWeight: '800' },
  category: { fontSize: 10, letterSpacing: 1.5, fontWeight: '800' },
  title: { fontSize: 31, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, marginTop: 9 },
  description: { fontSize: 15, lineHeight: 22, marginTop: 11 },
  address: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 13, marginTop: 18, flexDirection: 'row', gap: 8, alignItems: 'center' },
  addressText: { fontSize: 12, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#D9E0D6', marginVertical: 26 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  visited: { fontSize: 14, lineHeight: 21, marginTop: 10 },
  photoPicker: { height: 124, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  photoPreview: { width: '100%', height: '100%', borderRadius: 20 },
  photoText: { fontSize: 14, fontWeight: '800', marginTop: 8 },
  photoHint: { fontSize: 11, marginTop: 4 },
  memoryInput: { minHeight: 90, borderWidth: 1, borderRadius: 18, padding: 14, fontSize: 14, lineHeight: 20, marginTop: 11, textAlignVertical: 'top' },
  complete: { height: 55, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 13 },
  completeText: { fontSize: 14, fontWeight: '800' },
});