// HoleComplete.tsx — the Hole View caddie panel once the ball is in: strokes, score name, putts
// and green in regulation, and on par 4s and 5s the "Fairway off the tee?" question.
import { Text, View } from "react-native";
import Chip from "@/components/Chip";
import { useTheme } from "@/theme";
import { formatToPar, scoreName } from "@/utils/scoring";

type HoleCompleteProps = {
  strokes: number;
  par: number | null;
  /** Worked out from where the shots were played; null when par isn't known */
  stats: { putts: number; gir: boolean } | null;
  /** The golfer's answer: true, false, or null when not answered */
  fairwayHit: boolean | null | undefined;
  /** Called with null when the selected answer is tapped again */
  onFairway: (hit: boolean | null) => void;
};

export default function HoleComplete({
  strokes,
  par,
  stats,
  fairwayHit,
  onFairway,
}: HoleCompleteProps) {
  const { colors, type, radius, space } = useTheme();
  return (
    <>
      <Text style={[type.overline, { color: colors.primary }]}>Hole complete</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space(1.5) }}>
        <Text style={[type.display, { flex: 1, color: colors.text }]} numberOfLines={1}>
          Holed in {strokes}
        </Text>
        {par != null && (
          <View
            style={{
              paddingHorizontal: space(2),
              paddingVertical: space(1),
              borderRadius: radius.pill,
              backgroundColor: colors.tint,
            }}
          >
            <Text style={[type.label, { color: colors.primary }]}>
              {scoreName(strokes, par)} ({formatToPar(strokes - par)})
            </Text>
          </View>
        )}
      </View>
      <Text style={[type.body, { color: colors.muted }]}>
        {[
          stats && `${stats.putts} ${stats.putts === 1 ? "putt" : "putts"}`,
          stats && (stats.gir ? "green in regulation" : "missed the green in regulation"),
          "Undo if that's wrong",
        ]
          .filter(Boolean)
          .join("  •  ")}
      </Text>
      {/* No fairway outlines in the course data, so the golfer says; par 3s have no fairway */}
      {(par ?? 4) >= 4 && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: space(1) }}>
          <Text style={[type.body, { flex: 1, color: colors.text }]}>Fairway off the tee?</Text>
          {(
            [
              ["Yes", true],
              ["No", false],
            ] as const
          ).map(([label, hit]) => {
            const selected = fairwayHit === hit;
            return (
              <Chip
                key={label}
                label={label}
                selected={selected}
                icon={selected ? "checkmark" : undefined}
                onPress={() => onFairway(selected ? null : hit)}
                accessibilityLabel={`Fairway hit: ${label}`}
              />
            );
          })}
        </View>
      )}
    </>
  );
}
