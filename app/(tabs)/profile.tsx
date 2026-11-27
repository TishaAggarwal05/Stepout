import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { useStepOut } from '@/context/StepOutContext';
import { useColors } from '@/hooks/useColors';

export default function ProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const { profile, baseLocation, preferences, journal, signOut } = useStepOut();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const performSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
      router.replace('/');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not sign out. Please try again.';
      setSignOutError(message);
      if (Platform.OS !== 'web') Alert.alert('Sign out failed', message);
    } finally {
      setIsSigningOut(false);
    }
  };

  const confirmSignOut = () => {
    const message = 'You can sign back in whenever you want.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Sign out? ${message}`)) void performSignOut();
      return;
    }
    Alert.alert('Sign out?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void performSignOut() },
    ]);
  };

  return <Screen contentContainerStyle={styles.container}>
    <View style={styles.avatar}><Text style={[styles.avatarText, { color: colors.card }]}>{(profile?.displayName?.[0] ?? 'E').toUpperCase()}</Text></View>
    <Text style={[styles.name, { color: colors.foreground }]}>{profile?.displayName ?? 'Explorer'}</Text>
    <Text style={[styles.email, { color: colors.mutedForeground }]}>{profile?.email ?? 'Demo account'}</Text>
    <View style={[styles.stats, { backgroundColor: colors.card, borderColor: colors.border }]}><View><Text style={[styles.statValue, { color: colors.foreground }]}>{journal.length}</Text><Text style={[styles.statLabel, { color: colors.mutedForeground }]}>places visited</Text></View><View style={[styles.divider, { backgroundColor: colors.border }]} /><View><Text style={[styles.statValue, { color: colors.foreground }]}>{preferences.length}</Text><Text style={[styles.statLabel, { color: colors.mutedForeground }]}>interests</Text></View></View>
    <Text style={[styles.label, { color: colors.foreground }]}>YOUR SETUP</Text>
    <Pressable onPress={() => router.push('/setup')} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={[styles.rowIcon, { backgroundColor: colors.secondary }]}><Feather name="map-pin" size={17} color={colors.primary} /></View><View style={styles.rowCopy}><Text style={[styles.rowTitle, { color: colors.foreground }]}>Base location</Text><Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{baseLocation}</Text></View><Feather name="chevron-right" size={18} color={colors.mutedForeground} /></Pressable>
    <Pressable onPress={() => router.push('/setup')} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}><View style={[styles.rowIcon, { backgroundColor: colors.secondary }]}><Feather name="heart" size={17} color={colors.primary} /></View><View style={styles.rowCopy}><Text style={[styles.rowTitle, { color: colors.foreground }]}>Preferences</Text><Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{preferences.join(' · ')}</Text></View><Feather name="chevron-right" size={18} color={colors.mutedForeground} /></Pressable>
    <Pressable
      disabled={isSigningOut}
      onPress={confirmSignOut}
      style={[styles.logout, { opacity: isSigningOut ? 0.6 : 1 }]}
    >
      <Feather name="log-out" size={16} color={colors.primary} />
      <Text style={[styles.logoutText, { color: colors.primary }]}>
        {isSigningOut ? 'Signing out...' : 'Sign out'}
      </Text>
    </Pressable>
    {signOutError ? (
      <Text style={[styles.signOutError, { color: colors.destructive }]}>{signOutError}</Text>
    ) : null}
  </Screen>;
}

const styles = StyleSheet.create({
  container: { paddingTop: 42, alignItems: 'center' },
  avatar: { width: 78, height: 78, borderRadius: 39, backgroundColor: '#F26D5B', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 30, fontWeight: '800' },
  name: { fontSize: 24, fontWeight: '800', marginTop: 16 },
  email: { fontSize: 13, marginTop: 4 },
  stats: { width: '100%', borderWidth: 1, borderRadius: 20, padding: 19, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 28, marginBottom: 30 },
  statValue: { fontSize: 25, fontWeight: '800', textAlign: 'center' },
  statLabel: { fontSize: 11, marginTop: 3 },
  divider: { width: 1, height: 34 },
  label: { alignSelf: 'flex-start', fontSize: 10, letterSpacing: 1.4, fontWeight: '800', marginBottom: 10 },
  row: { width: '100%', borderWidth: 1, borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1, marginLeft: 11 },
  rowTitle: { fontSize: 14, fontWeight: '800' },
  rowSub: { fontSize: 11, marginTop: 4 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 20 },
  logoutText: { fontSize: 13, fontWeight: '800' },
  signOutError: { fontSize: 12, marginTop: 10, textAlign: 'center' },
});