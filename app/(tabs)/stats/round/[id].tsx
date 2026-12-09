// Round Details (mockup-12-round-details.png). One saved round hole by hole, with Edit Scores
// and Delete.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BackHeader from "@/components/BackHeader";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import ScoreGrid from "@/components/ScoreGrid";
import ShotMap from "@/components/ShotMap";
import Stat from "@/components/Stat";
import { MAP_ATTRIBUTION, TEST_COURSE_ID } from "@/services/courseHoles";
import { useUnits } from "@/services/profile";
import { useRounds } from "@/services/rounds";
import { useTheme } from "@/theme";
import type { HoleScore } from "@/types/round";
import { confirmAction } from "@/utils/confirm";
import { formatDayDate } from "@/utils/date";
import { formatYards, yardsBetween } from "@/utils/distance";
import {
  fairways,
  formatRatio,
  formatToPar,
  greens,
  holesLabel,
  isComplete,
  nines,
  scoredHoles,
  toPar,
  totalPar,
  totalPutts,
  totalStrokes,
} from "@/utils/scoring";

function confirmDelete(onConfirm: () => void) {
  confirmAction({
    title: "Delete round?",
    message: "This round will be removed from this phone. This can't be undone.",
    confirmText: "Delete",
    destructive: true,
    onConfirm,
  });
}

export default function RoundDetails() {
  const { colors, type, radius, shadow, screenPadding, space } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getRound, deleteRound, loading } = useRounds();
  const [error, setError] = useState<string | null>(null);
  const [mapHole, setMapHole] = useState<number | null>(null);
  const round = getRound(id);

  if (!round) {
    return (
      <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ padding: screenPadding, gap: space(2) }}>
          <BackHeader title="Round Details" fallback="/stats/history" />
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: space(6) }} />
          ) : (
            <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>
              This round isn&apos;t saved on this phone any more.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const holes = round.holes;
  const diff = toPar(holes);
  const putts = totalPutts(holes);
  const complete = isComplete(round);
  const subtitle = [formatDayDate(round.playedOn), holesLabel(round.holesPlayed)];
  if (round.tees) subtitle.push(`${round.tees} tees`);

  async function handleDelete() {
    try {
      await deleteRound(round!.id);
      if (router.canGoBack()) router.back();
      else router.replace("/stats/history");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't delete the round.");
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: screenPadding, paddingTop: space(1), gap: space(2) }}
      >
        <BackHeader title="Round Details" fallback="/stats/history" />

        {/* Course and score */}
        <View
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              padding: space(2.5),
              gap: space(1.5),
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
            },
            shadow,
          ]}
        >
          <View style={{ flex: 1, gap: space(0.5) }}>
            <Text style={[type.sectionTitle, { color: colors.text }]} numberOfLines={2}>
              {round.courseName}
            </Text>
            <Text style={[type.body, { color: colors.muted }]}>{subtitle.join("  •  ")}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[type.score, { color: colors.primary }]}>{totalStrokes(holes)}</Text>
            <Text style={[type.body, { color: colors.muted }]}>
              {complete ? formatToPar(diff) : `thru ${scoredHoles(holes).length}`}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: space(1.5) }}>
          <Stat value={formatRatio(fairways(holes))} label="Fairways" />
          <Stat value={formatRatio(greens(holes))} label="Greens (GIR)" />
          <Stat value={putts === null ? "–" : String(putts)} label="Putts" />
        </View>

        {nines(holes).map((nine) => (
          <View key={nine.label} style={{ gap: space(1) }}>
            <Text accessibilityRole="header" style={[type.sectionTitle, { color: colors.text }]}>
              {nine.label}
              {"   "}
              {totalStrokes(nine.holes)} (par {totalPar(nine.holes)})
            </Text>
            <ScoreGrid holes={nine.holes} />
          </View>
        ))}

        <Text style={[type.sectionTitle, { color: colors.primary }]}>
          Total {totalStrokes(holes)} ({formatToPar(diff)})
          {putts !== null ? `  •  ${putts} putts` : ""}
        </Text>

        <ShotMapSection
          holes={holes}
          selected={mapHole}
          onSelect={setMapHole}
          // Test rounds are laid out where the golfer stood, not from OpenStreetMap
          osmCredit={round.courseId !== TEST_COURSE_ID}
        />

        {error && (
          <Text accessibilityRole="alert" style={[type.body, { color: colors.danger }]}>
            {error}
          </Text>
        )}

        <Button
          label="Edit Scores"
          variant="secondary"
          onPress={() => router.push({ pathname: "/stats/edit", params: { id: round.id } })}
        />
        <Pressable
          onPress={() => confirmDelete(handleDelete)}
          accessibilityRole="button"
          style={{
            minHeight: 48,
            flexDirection: "row",
            gap: space(1),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="trash-outline" size={20} color={colors.danger} />
          <Text style={[type.label, { color: colors.danger }]}>Delete round</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Where each shot and putt was played from, for holes played with GPS tracking */
function ShotMapSection({
  holes,
  selected,
  onSelect,
  osmCredit,
}: {
  holes: HoleScore[];
  selected: number | null;
  onSelect: (hole: number) => void;
  osmCredit: boolean;
}) {
  const { colors, type, space } = useTheme();
  const unit = useUnits();
  const tracked = holes.filter((h) => h.track && h.track.shots.length > 0);
  if (tracked.length === 0) return null;
  const hole = tracked.find((h) => h.number === selected) ?? tracked[0];
  const track = hole.track!;
  const putts = track.shots.filter((s) => s.putt);
  const holed = track.shots[track.shots.length - 1]?.holed;
  const puttText = !holed
    ? `Not finished with "In the hole", so putts aren't counted.`
    : putts.length === 0
      ? "Holed from off the green, no putts."
      : `${putts.length} ${putts.length === 1 ? "putt" : "putts"}, from ` +
        putts.map((p) => formatYards(yardsBetween(p, track.pin), unit)).join(", ") +
        ".";

  const dot = (color: string, text: string) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space(0.75) }}>
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          borderWidth: 1.5,
          borderColor: colors.onMap,
          backgroundColor: color,
        }}
      />
      <Text style={[type.caption, { color: colors.muted }]}>{text}</Text>
    </View>
  );

  return (
    <View style={{ gap: space(1) }}>
      <Text accessibilityRole="header" style={[type.sectionTitle, { color: colors.text }]}>
        Shot map
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: space(1) }}>
          {tracked.map((h) => (
            <Chip
              key={h.number}
              label={`Hole ${h.number}`}
              selected={h.number === hole.number}
              onPress={() => onSelect(h.number)}
            />
          ))}
        </View>
      </ScrollView>
      <ShotMap key={hole.number} track={track} />
      <View style={{ flexDirection: "row", gap: space(2) }}>
        {dot(colors.sky, "Shot")}
        {dot(colors.accent, "Putt")}
      </View>
      <Text style={[type.body, { color: colors.muted }]}>{puttText}</Text>
      {osmCredit && <Text style={[type.caption, { color: colors.muted }]}>{MAP_ATTRIBUTION}</Text>}
    </View>
  );
}
