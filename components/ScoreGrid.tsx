// ScoreGrid.tsx — Hole / Par / Score table for one nine (mockups 08 Scorecard and 12 Round Details).
// Pass onSelectHole to make the columns tappable; the selected hole's score is circled.
import { Pressable, Text, View } from "react-native";
import type { HoleScore } from "@/types/round";
import { useTheme } from "../theme";

type Props = {
  /** Up to 9 holes */
  holes: HoleScore[];
  selectedHole?: number;
  onSelectHole?: (holeNumber: number) => void;
};

const LABEL_WIDTH = 52;

export default function ScoreGrid({ holes, selectedHole, onSelectHole }: Props) {
  const { colors, type, radius, shadow, space } = useTheme();
  const rowLabel = [type.caption, { width: LABEL_WIDTH, color: colors.muted, fontSize: 14 }];

  return (
    <View
      style={[
        {
          flexDirection: "row",
          paddingVertical: space(1.5),
          paddingHorizontal: space(1.5),
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
        },
        shadow,
      ]}
    >
      <View style={{ gap: space(1.5) }}>
        <Text style={rowLabel}>Hole</Text>
        <Text style={rowLabel}>Par</Text>
        <Text style={rowLabel}>Score</Text>
      </View>

      {holes.map((hole) => {
        const selected = hole.number === selectedHole;
        const scored = hole.strokes !== null;
        return (
          <Pressable
            key={hole.number}
            onPress={onSelectHole ? () => onSelectHole(hole.number) : undefined}
            disabled={!onSelectHole}
            accessibilityRole={onSelectHole ? "button" : undefined}
            accessibilityState={onSelectHole ? { selected } : undefined}
            accessibilityLabel={`Hole ${hole.number}, par ${hole.par}, ${
              scored
                ? hole.pickedUp
                  ? `picked up, counts as ${hole.strokes}`
                  : `score ${hole.strokes}`
                : "not scored"
            }`}
            style={{ flex: 1, alignItems: "center", gap: space(1.5) }}
          >
            <Text style={[type.caption, { color: colors.muted, fontSize: 14 }]}>{hole.number}</Text>
            <Text style={[type.caption, { color: colors.text, fontSize: 14 }]}>{hole.par}</Text>
            <View
              style={{
                width: 28,
                height: 28,
                marginTop: -5,
                borderRadius: radius.pill,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: selected ? colors.primary : "transparent",
              }}
            >
              <Text
                style={[
                  type.caption,
                  {
                    fontSize: 14,
                    fontWeight: "700",
                    color: selected ? colors.onPrimary : scored ? colors.text : colors.muted,
                  },
                ]}
              >
                {scored ? (hole.pickedUp ? "X" : hole.strokes) : "–"}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
