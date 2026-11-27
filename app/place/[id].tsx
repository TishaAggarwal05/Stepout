import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { PlaceRating, useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function PlaceDetailScreen() {
  const { id, edit } = useLocalSearchParams<{ id: string; edit?: string }>();
  const colors = useColors();
  const router = useRouter();
  const {
    completePlace,
    updateJournalEntry,
    profile,
    isReady,
    journal,
    places,
    wishlist,
    itineraries,
    toggleWishlist,
    addToItinerary,
  } = useStepOut();
  const journalEntry = journal.find((entry) => entry.id === id);
  const place = [
    ...places,
    ...wishlist,
    ...itineraries.flatMap((day) => day.places),
    ...journal,
  ].find((item) => item.id === id);
  const [memory, setMemory] = useState('');
  const [photoUri, setPhotoUri] = useState<string>();
  const [reviewRating, setReviewRating] = useState<PlaceRating | null>(null);
  useEffect(() => {
    if (!journalEntry) return;
    setMemory(journalEntry.memory);
    setPhotoUri(journalEntry.photoUri);
    setReviewRating(journalEntry.reviewRating ?? null);
  }, [journalEntry?.id, journalEntry?.memory, journalEntry?.photoUri, journalEntry?.reviewRating]);
  if (!isReady) return null;
  if (!profile) return <Redirect href="/" />;
  if (!place) return null;
  const visited = Boolean(journalEntry);
  const editing = visited && edit === 'true';
  const saved = wishlist.some((item) => item.id === place.id);
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const planned = itineraries.find((day) => day.date === todayKey)?.places.some((item) => item.id === place.id) ?? false;
  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8 });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  };
  const complete = async () => {
    await completePlace(place, memory.trim(), photoUri, reviewRating ?? undefined);
    Alert.alert('Added to your journal', 'Nice. Three new places are waiting for you.', [{ text: 'Keep exploring', onPress: () => router.replace('/(tabs)') }]);
  };
  const saveChanges = async () => {
    await updateJournalEntry(place.id, {
      memory: memory.trim(),
      photoUri: photoUri ?? null,
      reviewRating,
    });
    router.back();
  };
  return <Screen>
    <Pressable onPress={() => router.back()} style={[styles.back, { backgroundColor: colors.card }]}><Feather name="arrow-left" size={18} color={colors.foreground} /><Text style={[styles.backText, { color: colors.foreground }]}>Explore</Text></Pressable>
    <View style={[styles.hero, { backgroundColor: place.accent }]}><Feather name={place.category === 'Nature' ? 'wind' : place.category === 'Cafes' ? 'coffee' : 'aperture'} size={42} color={colors.foreground} /><View style={styles.heroBadge}><Text style={[styles.heroBadgeText, { color: colors.foreground }]}>{place.distance} away</Text></View></View>
    <Text style={[styles.category, { color: colors.primary }]}>{place.category.toUpperCase()}</Text>
    <Text style={[styles.title, { color: colors.foreground }]}>{place.name}</Text>
    <Text style={[styles.description, { color: colors.mutedForeground }]}>{place.description}</Text>
    <View style={[styles.address, { borderColor: colors.border }]}><Feather name="map-pin" size={15} color={colors.primary} /><Text style={[styles.addressText, { color: colors.foreground }]}>{place.address}</Text></View>
    <View style={styles.planActions}>
      <Pressable onPress={() => { void toggleWishlist(place); }} style={[styles.planButton, { backgroundColor: colors.secondary }]}>
        <Feather name="bookmark" size={16} color={saved ? colors.primary : colors.foreground} />
        <Text style={[styles.planButtonText, { color: colors.foreground }]}>{saved ? 'Saved for later' : 'Add to wishlist'}</Text>
      </Pressable>
      <Pressable
        disabled={planned}
        onPress={() => { void addToItinerary(todayKey, place); }}
        style={[styles.planButton, { backgroundColor: colors.secondary, opacity: planned ? 0.6 : 1 }]}
      >
        <Feather name={planned ? 'check' : 'calendar'} size={16} color={colors.foreground} />
        <Text style={[styles.planButtonText, { color: colors.foreground }]}>{planned ? 'Planned for today' : 'Add to today'}</Text>
      </Pressable>
    </View>
    <View style={styles.divider} />
    <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{editing ? 'Update your memory' : visited ? 'You already have this one.' : 'Make it a memory'}</Text>
    {visited && !editing ? <Text style={[styles.visited, { color: colors.mutedForeground }]}>This place is in your journal. Keep looking around for your next little discovery.</Text> : <>
      <Pressable onPress={pickPhoto} style={[styles.photoPicker, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
        {photoUri ? <Image source={{ uri: photoUri }} style={styles.photoPreview} /> : <><Feather name="camera" size={21} color={colors.primary} /><Text style={[styles.photoText, { color: colors.foreground }]}>Add a photo</Text><Text style={[styles.photoHint, { color: colors.mutedForeground }]}>From your camera roll</Text></>}
      </Pressable>
      {photoUri ? (
        <Pressable onPress={() => setPhotoUri(undefined)} style={styles.removePhoto}>
          <Text style={[styles.removePhotoText, { color: colors.destructive }]}>Remove photo</Text>
        </Pressable>
      ) : null}
      <TextInput value={memory} onChangeText={setMemory} multiline placeholder="What did you notice?" placeholderTextColor={colors.mutedForeground} style={[styles.memoryInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]} />
      <View style={styles.review}>
        <View style={styles.reviewTitleRow}>
          <Text style={[styles.reviewLabel, { color: colors.foreground }]}>Rate this visit (optional)</Text>
          {reviewRating ? (
            <Pressable onPress={() => setReviewRating(null)}>
              <Text style={[styles.clearRating, { color: colors.primary }]}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.reviewStars}>
          {([1, 2, 3, 4, 5] as const).map((rating) => (
            <Pressable
              key={rating}
              accessibilityRole="button"
              accessibilityLabel={`Rate ${place.name} ${rating} out of 5 stars`}
              accessibilityState={{ selected: reviewRating === rating }}
              onPress={() => setReviewRating(rating)}
              style={styles.reviewStar}
            >
              <Feather
                name="star"
                size={25}
                color={reviewRating !== null && rating <= reviewRating ? colors.primary : colors.border}
              />
            </Pressable>
          ))}
        </View>
      </View>
      <Pressable
        onPress={editing ? saveChanges : complete}
        style={({ pressed }) => [styles.complete, { backgroundColor: colors.foreground, opacity: pressed ? 0.82 : 1 }]}
      >
        <Feather name={editing ? 'save' : 'check-circle'} size={18} color={colors.card} />
        <Text style={[styles.completeText, { color: colors.card }]}>{editing ? 'Save changes' : 'Mark as visited'}</Text>
      </Pressable>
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
  planActions: { flexDirection: 'row', gap: 9, marginTop: 14 },
  planButton: { flex: 1, minHeight: 46, borderRadius: 15, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  planButtonText: { fontSize: 11, fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#D9E0D6', marginVertical: 26 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  visited: { fontSize: 14, lineHeight: 21, marginTop: 10 },
  photoPicker: { height: 124, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  photoPreview: { width: '100%', height: '100%', borderRadius: 20 },
  photoText: { fontSize: 14, fontWeight: '800', marginTop: 8 },
  photoHint: { fontSize: 11, marginTop: 4 },
  removePhoto: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 3 },
  removePhotoText: { fontSize: 11, fontWeight: '700' },
  memoryInput: { minHeight: 90, borderWidth: 1, borderRadius: 18, padding: 14, fontSize: 14, lineHeight: 20, marginTop: 11, textAlignVertical: 'top' },
  review: { marginTop: 16 },
  reviewTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reviewLabel: { fontSize: 13, fontWeight: '800' },
  clearRating: { fontSize: 11, fontWeight: '800' },
  reviewStars: { flexDirection: 'row', marginLeft: -5, marginTop: 5 },
  reviewStar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  complete: { height: 55, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 13 },
  completeText: { fontSize: 14, fontWeight: '800' },
});