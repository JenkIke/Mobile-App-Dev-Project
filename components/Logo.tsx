// Logo.tsx — the TeeMetric flag mark (design/assets/logo/logo-mark.svg) drawn with plain Views,
// so no SVG library is needed. Proportions come from the SVG's 140 x 140 viewBox.
import { View } from "react-native";
import { useTheme } from "../theme";

export default function Logo({ size = 140 }: { size?: number }) {
  const { colors, course } = useTheme();
  const u = size / 140; // one SVG unit

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="TeeMetric logo"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.onHero,
      }}
    >
      {/* hole */}
      <View
        style={{
          position: "absolute",
          left: 45 * u,
          top: 100 * u,
          width: 50 * u,
          height: 14 * u,
          borderRadius: 25 * u,
          backgroundColor: course.water,
        }}
      />
      {/* pole */}
      <View
        style={{
          position: "absolute",
          left: 67 * u,
          top: 30 * u,
          width: 5 * u,
          height: 80 * u,
          borderRadius: 2 * u,
          backgroundColor: colors.heroBg,
        }}
      />
      {/* flag: a triangle made from borders */}
      <View
        style={{
          position: "absolute",
          left: 81 * u,
          top: 34 * u,
          width: 0,
          height: 0,
          borderTopWidth: 13 * u,
          borderBottomWidth: 13 * u,
          borderLeftWidth: 27 * u,
          borderTopColor: "transparent",
          borderBottomColor: "transparent",
          borderLeftColor: colors.accent,
        }}
      />
    </View>
  );
}
