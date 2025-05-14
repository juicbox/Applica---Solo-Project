import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/useColorScheme';
import { AuthProvider, useAuth } from './AuthContext';

function RootLayoutNavigation() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();

  // Check if the path is within protected group
  const isInTabsGroup = segments[0] === '(tabs)';
  const isAuthRoute = pathname === '/login';

  useEffect(() => {
    if (loading) return;

    // If the user is not signed in and trying to access a protected route,
    // redirect them to the login page
    if (!user && isInTabsGroup) {
      router.replace('/login');
    } else if (user && isAuthRoute) {
      // If the user is signed in and trying to access auth routes,
      // redirect them to the dashboard
      router.replace('/(tabs)/dashboard');
    }
  }, [user, loading, isInTabsGroup, isAuthRoute]);

  if (user) {
    // Show the tab layout for authenticated users
    return (
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="application-details/[id]" options={{ 
        title: 'Application Details', 
        headerStyle: { backgroundColor: '#1e1e1e' },
        headerTintColor: '#f5f5f7',
      }} />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="light" />
      <AuthProvider>
        <RootLayoutNavigation />
      </AuthProvider>
    </ThemeProvider>
  );
}
