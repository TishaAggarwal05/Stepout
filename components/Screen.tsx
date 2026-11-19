import { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

export function Screen({ children, scroll = true, contentContainerStyle }: {
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: object;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const paddingTop = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const content = (
    <View style={[styles.inner, { paddingTop, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 24 }, contentContainerStyle]}>
      {children}
    </View>
  );
  return scroll ? (
    <ScrollView style={[styles.screen, { backgroundColor: colors.background }]} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {content}
    </ScrollView>
  ) : <View style={[styles.screen, { backgroundColor: colors.background }]}>{content}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  inner: { flex: 1, paddingHorizontal: 20 },
});