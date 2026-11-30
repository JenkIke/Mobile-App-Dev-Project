// RoundRow.tsx — one past round: course, date, holes and score (Figma: RoundRow)
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme";

type RoundRowProps = {
  course: string;
  date: string;
  holes: number;
  score: number;
  onPress?: () => void;
};

export default function RoundRow({ course, date, holes, score, onPress }: RoundRowProps) {
  const { colors, type, radius, shadow, space } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${course}, ${date}, ${holes} holes, score ${score}`}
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
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.heading, { color: colors.text }]} numberOfLines={1}>
          {course}
        </Text>
        <Text style={[type.body, { color: colors.muted }]}>
          {date} • {holes} holes
        </Text>
      </View>
      <Text style={[type.display, { color: colors.primary, marginLeft: space(1.5) }]}>{score}</Text>
    </Pressable>
  );
}
