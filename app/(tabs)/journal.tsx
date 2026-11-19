import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { PlaceCard } from '@/components/PlaceCard';
import { Screen } from '@/components/Screen';
import { useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function JournalScreen() {
  const colors = useColors();
  const router = useRouter();
  const { journal } = useStepOut();
  return <Screen contentContainerStyle={styles.container}>
    <Text style={[styles.eyebrow, { color: colors.primary }]}>YOUR LITTLE ARCHIVE</Text>
    <Text style={[styles.title, { color: colors.foreground }]}>The places{'\n'}you made yours.</Text>
    <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{journal.length ? `${journal.length} memory${journal.length === 1 ? '' : 'ies'} collected so far.` : 'Your first memory is waiting just outside.'}</Text>
    {journal.length ? <View style={styles.list}>{journal.map((entry) => <View key={`${entry.id}-${entry.visitedAt}`} style={[styles.entry, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {entry.photoUri ? <Image source={{ uri: entry.photoUri }} style={styles.photo} /> : <View style={[styles.photo, { backgroundColor: entry.accent }]}><Feather name="camera" size={22} color={colors.foreground} /></View>}
      <View style={styles.entryCopy}><Text style={[styles.category, { color: colors.primary }]}>{entry.category.toUpperCase()}</Text><Text style={[styles.name, { color: colors.foreground }]}>{entry.name}</Text><Text style={[styles.memory, { color: colors.mutedForeground }]} numberOfLines={2}>{entry.memory || 'A place worth remembering.'}</Text><Text style={[styles.date, { color: colors.mutedForeground }]}>{new Date(entry.visitedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</Text></View>
    </View>)}</View> : <View style={[styles.empty, { borderColor: colors.border, backgroundColor: colors.card }]}><View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}><Feather name="book-open" size={26} color={colors.primary} /></View><Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nothing here yet</Text><Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Visit a recommended place and add a photo or a thought. This is your map, in memories.</Text></View>}
    <Text style={[styles.note, { color: colors.mutedForeground }]}><Feather name="heart" size={11} /> No checklists. Just places you remember.</Text>
  </Screen>;
}

const styles = StyleSheet.create({
  container: { paddingTop: 28 },
  eyebrow: { fontSize: 10, letterSpacing: 1.6, fontWeight: '800' },
  title: { fontSize: 35, lineHeight: 39, letterSpacing: -1, fontWeight: '800', marginTop: 14 },
  subtitle: { fontSize: 14, marginTop: 14, marginBottom: 28 },
  list: { gap: 12 },
  entry: { borderWidth: 1, borderRadius: 22, padding: 11, flexDirection: 'row' },
  photo: { width: 93, height: 115, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  entryCopy: { flex: 1, padding: 4, paddingLeft: 13 },
  category: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  name: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  memory: { fontSize: 12, lineHeight: 17, marginTop: 6 },
  date: { fontSize: 11, fontWeight: '600', marginTop: 10 },
  empty: { borderWidth: 1, borderRadius: 24, padding: 26, alignItems: 'center', marginTop: 5 },
  emptyIcon: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 16 },
  emptyText: { textAlign: 'center', fontSize: 13, lineHeight: 20, marginTop: 8 },
  note: { textAlign: 'center', fontSize: 11, marginTop: 22 },
});