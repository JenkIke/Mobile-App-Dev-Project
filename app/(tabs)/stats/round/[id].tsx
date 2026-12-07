// Round Details (mockup-12-round-details.png). One saved round hole by hole, with Edit Scores
// and Delete.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BackHeader from "@/components/BackHeader";
import Button from "@/components/Button";
import ScoreGrid from "@/components/ScoreGrid";
import Stat from "@/components/Stat";
import { useRounds } from "@/services/rounds";
import { useTheme } from "@/theme";
import { confirmAction } from "@/utils/confirm";
import { formatDayDate } from "@/utils/date";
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
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[type.heading, { color: colors.text, fontSize: 20 }]} numberOfLines={2}>
              {round.courseName}
            </Text>
            <Text style={[type.body, { color: colors.muted }]}>{subtitle.join("  •  ")}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[type.display, { color: colors.primary, fontSize: 44, lineHeight: 52 }]}>
              {totalStrokes(holes)}
            </Text>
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
            <Text
              accessibilityRole="header"
              style={[type.heading, { color: colors.text, fontSize: 20 }]}
            >
              {nine.label}
              {"   "}
              {totalStrokes(nine.holes)} (par {totalPar(nine.holes)})
            </Text>
            <ScoreGrid holes={nine.holes} />
          </View>
        ))}

        <Text style={[type.heading, { color: colors.primary, fontSize: 20 }]}>
          Total {totalStrokes(holes)} ({formatToPar(diff)})
          {putts !== null ? `  •  ${putts} putts` : ""}
        </Text>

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
