// colors.ts — CaddyUp colour tokens (same names as the "CaddyUp Colors" variables in Figma)

export const lightColors = {
  bg: "#F5F7F2", // screen background
  surface: "#FFFFFF", // cards, tab bar, inputs
  surfaceRaised: "#FFFFFF", // bottom sheets, caddie panel, modals
  border: "#E5E7EB", // dividers, outlines
  text: "#1C1C1E", // main text
  muted: "#6B7280", // captions, secondary text
  primary: "#1B5E20", // buttons, active chips, green text
  onPrimary: "#FFFFFF", // text on primary buttons
  primaryLight: "#4CAF50", // toggles, distance bars
  tint: "#E8F5E9", // light green panels
  accent: "#F9A825", // highlight button (flag yellow)
  onAccent: "#0F2E14", // text on accent buttons
  sky: "#0E87CC", // GPS dot, distance badge, avatar
  skyText: "#0A6AA1", // small blue text, links
  skyTint: "#E4F4FD", // info chips, tip boxes
  danger: "#D32F2F", // errors, delete
  success: "#2E7D32", // saved confirmations, scores under par
  warning: "#BF360C", // offline notes, unscored holes (darker than Figma's #E65100 for 4.5:1 contrast on white)
  heroBg: "#0F2E14", // Splash + Hole View background (dark green)
  onHero: "#FFFFFF", // main text on heroBg
  onHeroMuted: "#C8E6C9", // secondary text on heroBg
  onHeroLink: "#6AC2F4", // tagline + links on heroBg
  heroSurface: "rgba(255,255,255,0.12)", // round buttons on heroBg
  scrim: "rgba(0,0,0,0.4)", // dimmed backdrop behind sheets and dialogs
  overlay: "rgba(0,0,0,0.6)", // dark pills and buttons floating on a map
  onMap: "#FFFFFF", // text, icons, outlines and lines drawn on maps / overlay
  onMapWarning: "#FFB74D", // weak GPS on the dark map pill (readable on overlay in both themes)
};

/** Every colour token. Dark mode must define the same names, or TypeScript shows an error. */
export type ColorTokens = { [K in keyof typeof lightColors]: string };
export type ColorName = keyof ColorTokens;

export const darkColors: ColorTokens = {
  bg: "#0E1612",
  surface: "#17221B",
  surfaceRaised: "#213027",
  border: "#2C3D32",
  text: "#E8F0EA",
  muted: "#9DADA3",
  primary: "#66BB6A",
  onPrimary: "#0E1612",
  primaryLight: "#2E7D32",
  tint: "#1A2E1F",
  accent: "#F9A825",
  onAccent: "#0E1612",
  sky: "#4FB3E8",
  skyText: "#7CC8F0",
  skyTint: "#12303F",
  danger: "#EF5350",
  success: "#81C784",
  warning: "#FFB74D",
  heroBg: "#0A120D",
  onHero: "#E8F0EA",
  onHeroMuted: "#9DADA3",
  onHeroLink: "#7CC8F0",
  heroSurface: "rgba(255,255,255,0.12)",
  scrim: "rgba(0,0,0,0.6)",
  overlay: "rgba(0,0,0,0.6)",
  onMap: "#FFFFFF",
  onMapWarning: "#FFB74D",
};

/** "#RRGGBB" + opacity (0-1) -> "rgba(r,g,b,a)", e.g. withAlpha(course.green, 0.35) */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Colours for the hole map illustration (Hole View screen) */
export type CourseColors = {
  rough: string;
  fairway: string;
  green: string;
  tee: string;
  water: string;
  bunker: string;
  flag: string;
  pin: string;
};

export const courseColors: { light: CourseColors; dark: CourseColors } = {
  light: {
    rough: "#5E8C3A",
    fairway: "#8BC34A",
    green: "#43A047",
    tee: "#AED581",
    water: "#6AC2F4",
    bunker: "#E9D8A6",
    flag: "#E53935",
    pin: "#FFFFFF",
  },
  dark: {
    rough: "#3F5F27",
    fairway: "#5E8A33",
    green: "#2E7D32",
    tee: "#7A9A5A",
    water: "#3B8DBF",
    bunker: "#A89A72",
    flag: "#EF5350",
    pin: "#E8F0EA",
  },
};
