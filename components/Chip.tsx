// Chip.tsx — pill-shaped filter button; green when selected (Figma: Chip)
import Ionicons from "@expo/vector-icons/Ionicons";
import { type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme";

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** Ionicons name shown before the label */
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** Small number after the label, e.g. how many filters are on. Hidden when 0. */
  count?: number;
  accessibilityLabel?: string;
};

export default function Chip({
  label,
  selected = false,
  onPress,
  icon,
  count = 0,
  accessibilityLabel,
}: ChipProps) {
  const { colors, type, radius, space } = useTheme();
  const fg = selected ? colors.onPrimary : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: space(0.75),
        height: 40,
        paddingHorizontal: space(1.75),
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {icon && <Ionicons name={icon} size={16} color={fg} />}
      <Text style={[type.body, { fontWeight: "500", color: fg }]}>{label}</Text>
      {count > 0 && (
        <View
          style={{
            minWidth: 20,
            height: 20,
            paddingHorizontal: 5,
            borderRadius: radius.pill,
            backgroundColor: selected ? colors.onPrimary : colors.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={[type.caption, { color: selected ? colors.primary : colors.onPrimary }]}>
            {count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
