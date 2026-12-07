// ThemeProvider.tsx — gives every screen the current theme and lets the user switch it
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useMemo, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useColorScheme, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from 'expo-router';
import { lightColors, darkColors, courseColors, type ColorTokens, type CourseColors } from './colors';
import { type } from './typography';
import { space, screenPadding, radius, shadow } from './spacing';

const THEME_STORAGE_KEY = "teemetric:theme-mode";

/** 'system' follows the phone's setting */
export type ThemeMode = 'system' | 'light' | 'dark';

export type AppTheme = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
  colors: ColorTokens;
  course: CourseColors;
  type: typeof type;
  space: typeof space;
  screenPadding: number;
  radius: typeof radius;
  shadow: ViewStyle;
  /** Pass to React Navigation so headers and tab bars match the app */
  navigationTheme: NavigationTheme;
};

const ThemeContext = createContext<AppTheme | null>(null);

type Props = {
  children: ReactNode;
  initialMode?: ThemeMode;
};

export function AppThemeProvider({ children, initialMode = 'system' }: Props) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [hydrated, setHydrated] = useState(false);
  const manuallyChanged = useRef(false);

  // Restore the user's saved appearance preference.
  useEffect(() => {
    let active = true;

    async function loadTheme() {
      try {
        const saved = await AsyncStorage.getItem(
          THEME_STORAGE_KEY
        );

        if (
          active &&
          !manuallyChanged.current &&
          (
            saved === "system" ||
            saved === "light" ||
            saved === "dark"
          )
        ) {
          setModeState(saved);
        }
      } catch (error) {
        console.warn("Couldn't load theme preference:", error);
      } finally {
        if (active) setHydrated(true);
      }
    }

    void loadTheme();

    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    manuallyChanged.current = true;
    setModeState(nextMode);
  }, []);

  // Save changes after the stored theme has been restored.
  useEffect(() => {
    if (!hydrated) return;

    AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(
      (error) => {
        console.warn(
          "Couldn't save theme preference:",
          error
        );
      }
    );
  }, [mode, hydrated]);

  const isDark =
    mode === "system"
      ? systemScheme === "dark"
      : mode === "dark";

  const value = useMemo<AppTheme>(() => {
    const colors = isDark ? darkColors : lightColors;
    const base = isDark ? DarkTheme : DefaultTheme;

    return {
      mode,
      setMode,
      isDark,
      colors,
      course: isDark
        ? courseColors.dark
        : courseColors.light,
      type,
      space,
      screenPadding,
      radius,
      shadow: shadow(isDark),

      navigationTheme: {
        ...base,
        colors: {
          ...base.colors,
          primary: colors.primary,
          background: colors.bg,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
          notification: colors.accent,
        },
      },
    };
  }, [isDark, mode, setMode]);

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): AppTheme {
  const theme = useContext(ThemeContext);

  if (!theme) {
    throw new Error(
      "useTheme must be used inside <AppThemeProvider>"
    );
  }

  return theme;
}