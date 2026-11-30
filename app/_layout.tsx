import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { SessionProvider, useSession } from "@/services/session";
import { AppThemeProvider, useTheme } from "@/theme";

// Keep the native splash up until we know whether a saved login exists,
// so signed-in users don't see the landing page flash first.
SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { navigationTheme } = useTheme();
  const { user, loading } = useSession();
  const signedIn = user !== null;

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  // Protected groups: signed-out users only reach (auth), signed-in users only reach (tabs).
  // Signing in or out swaps groups automatically.
  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <AppThemeProvider>
        <RootStack />
      </AppThemeProvider>
    </SessionProvider>
  );
}
