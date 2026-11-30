// spacing.ts — layout tokens from the Figma file
import { Platform, type ViewStyle } from 'react-native';

/** 8-pt grid: space(1) = 8, space(2) = 16, space(3) = 24 ... */
export const space = (n: number): number => n * 8;


export const screenPadding = 24;

export const radius = {
  sm: 12,    // inputs, search bar
  md: 14,    // buttons
  lg: 16,    // cards
  xl: 24,    // bottom sheets, big panels
  pill: 999, // chips, avatars, toggles
} as const;


export function shadow(isDark: boolean): ViewStyle {
  return (
    Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#000',
        shadowOpacity: isDark ? 0.3 : 0.08,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: isDark ? 2 : 3 },
      default: {},
    }) ?? {}
  );
}
