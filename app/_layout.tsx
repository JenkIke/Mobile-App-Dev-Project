import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { BagProvider } from "@/services/bag";
import { RoundsProvider } from "@/services/rounds";
import { SessionProvider, useSession } from "@/services/session";
import { AppThemeProvider, useTheme } from "@/theme";
import { ProfileProvider } from "@/services/profile";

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
  // redirectTo must be a real page: without it the web URL becomes "/(auth)", which doesn't exist.
  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={signedIn} redirectTo="/splash">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="round" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <ProfileProvider>
        <BagProvider>
          <RoundsProvider>
            <AppThemeProvider>
              <RootStack />
            </AppThemeProvider>
          </RoundsProvider>
        </BagProvider>
      </ProfileProvider>
    </SessionProvider>
  );
}
