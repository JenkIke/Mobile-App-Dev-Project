// GreenDistances.tsx — on Hole View, distances to the back, middle (the pin) and front of the
// green in a tab that slides out from the left edge of the map. Closed, it's a small flag button.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import Animated, { SlideInLeft, SlideOutLeft } from "react-native-reanimated";
import { useUnits } from "@/services/profile";
import { useTheme } from "@/theme";
import { fromYards, unitName } from "@/utils/distance";

type GreenDistancesProps = {
  /** Yards to each part of the green; front and back are null when the green's shape isn't known */
  front: number | null;
  center: number;
  back: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function GreenDistances({
  front,
  center,
  back,
  open,
  onOpenChange,
}: GreenDistancesProps) {
  const { colors, type, radius, space, shadow } = useTheme();
  const unit = useUnits();
  const spoken = (yds: number | null) => (yds == null ? "unknown" : fromYards(yds, unit));

  if (!open) {
    return (
      <Animated.View
        key="green-closed"
        entering={SlideInLeft.duration(160)}
        style={{ position: "absolute", top: space(2), left: 0 }}
      >
        <Pressable
          onPress={() => onOpenChange(true)}
          accessibilityRole="button"
          accessibilityLabel="Show distances to the green"
          accessibilityState={{ expanded: false }}
          hitSlop={8}
          style={({ pressed }) => ({
            alignItems: "center",
            gap: space(0.25),
            paddingVertical: space(1.5),
            paddingHorizontal: space(1),
            borderTopRightRadius: radius.lg,
            borderBottomRightRadius: radius.lg,
            backgroundColor: colors.overlay,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="flag-outline" size={16} color={colors.onMap} />
          <Ionicons name="chevron-forward" size={20} color={colors.onMap} />
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      key="green-open"
      entering={SlideInLeft.duration(200)}
      exiting={SlideOutLeft.duration(160)}
      style={[{ position: "absolute", top: space(2), left: 0 }, shadow]}
    >
      <Pressable
        onPress={() => onOpenChange(false)}
        accessibilityRole="button"
        accessibilityLabel={`To the green in ${unitName(unit)}: front ${spoken(front)}, centre ${spoken(center)}, back ${spoken(back)}`}
        accessibilityHint="Hides the green distances"
        accessibilityState={{ expanded: true }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: space(1.5),
          paddingVertical: space(1.5),
          paddingLeft: space(2),
          paddingRight: space(1),
          borderTopRightRadius: radius.lg,
          borderBottomRightRadius: radius.lg,
          backgroundColor: colors.surface,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ gap: space(1) }}>
          <Text style={[type.overline, { color: colors.primary }]}>To green</Text>
          {(
            [
              ["Back", back, colors.text],
              ["Center", center, colors.sky],
              ["Front", front, colors.text],
            ] as const
          ).map(([labelText, yds, color]) =>
            yds == null ? null : (
              <View key={labelText}>
                <Text style={[type.caption, { color: colors.muted }]}>{labelText}</Text>
                <Text style={[type.title, { color, lineHeight: 30 }]}>{fromYards(yds, unit)}</Text>
              </View>
            ),
          )}
        </View>
        <Ionicons name="chevron-back" size={20} color={colors.muted} />
      </Pressable>
    </Animated.View>
  );
}
