import { useEffect } from 'react';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { useStepOut } from '@/context/StepOutContext';

export default function TabLayout() {
  const colors = useColors();
  const { profile, isReady } = useStepOut();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !profile && pathname !== '/') {
      router.replace('/');
    }
  }, [isReady, pathname, profile, router]);

  if (!isReady || !profile) return null;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          height: 84,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color, size }) => (
            <Feather
              name="compass"
              color={typeof color === 'number' ? String(color) : color ?? undefined}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarIcon: ({ color, size }) => (
            <Feather
              name="book-open"
              color={typeof color === 'number' ? String(color) : color ?? undefined}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="plans"
        options={{
          title: 'Plan',
          tabBarIcon: ({ color, size }) => (
            <Feather
              name="heart"
              color={typeof color === 'number' ? String(color) : color ?? undefined}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="surprise"
        options={{
          title: 'Surprise',
          tabBarIcon: ({ color, size }) => (
            <Feather
              name="zap"
              color={typeof color === 'number' ? String(color) : color ?? undefined}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Feather
              name="user"
              color={typeof color === 'number' ? String(color) : color ?? undefined}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
