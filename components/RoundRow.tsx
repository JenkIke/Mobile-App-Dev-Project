// RoundRow.tsx — one past round: course, date, holes and score (Figma: RoundRow)
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme";

type RoundRowProps = {
  course: string;
  date: string;
  holes: number;
  score: number;
  onPress?: () => void;
  /** Replaces "{holes} holes" after the date, e.g. "Front 9" */
  detail?: string;
};

export default function RoundRow({ course, date, holes, score, onPress, detail }: RoundRowProps) {
  const holesText = detail ?? `${holes} holes`;
  const { colors, type, radius, shadow, space } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${course}, ${date}, ${holesText}, score ${score}`}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: space(2),
          paddingHorizontal: space(2),
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
        },
        shadow,
      ]}
    >
      <View style={{ flex: 1, gap: space(0.25) }}>
        <Text style={[type.heading, { color: colors.text }]} numberOfLines={1}>
          {course}
        </Text>
        <Text style={[type.body, { color: colors.muted }]}>
          {date} • {holesText}
        </Text>
      </View>
      <Text style={[type.display, { color: colors.primary, marginLeft: space(1.5) }]}>{score}</Text>
    </Pressable>
  );
}
