// Stat.tsx — number + caption tile (Figma: Stat)
import { Text, View } from "react-native";
import { useTheme } from "../theme";

export default function Stat({ value, label }: { value: string; label: string }) {
  const { colors, type, radius, shadow, space } = useTheme();
  return (
    <View
      style={[
        {
          flex: 1,
          paddingVertical: 18,
          paddingHorizontal: 14,
          gap: space(0.5),
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
        },
        shadow,
      ]}
    >
      <Text style={[type.title, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[type.body, { color: colors.muted, fontSize: 14 }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
