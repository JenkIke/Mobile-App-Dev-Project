// Round Summary (mockup-09-round-summary.png). Shown after a round is saved.
//   router.push({ pathname: "/round/summary", params: { id } })
// Optional `done` param: where Done goes (default "/stats"). The in-round Scorecard should pass
// done: "/" so Done returns Home and Back can't reopen the finished round (ARCHITECTURE.md §11).
import { router, useLocalSearchParams, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, ScrollView, Share, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "@/components/Button";
import InsightCard from "@/components/InsightCard";
import Stat from "@/components/Stat";
import { useRounds } from "@/services/rounds";
import { useTheme } from "@/theme";
import type { Round } from "@/types/round";
import { formatDayDate } from "@/utils/date";
import {
  bestHole,
  fairways,
  formatRatio,
  formatToPar,
  greens,
  holesLabel,
  isComplete,
  roundInsight,
  scoredHoles,
  toPar,
  totalPutts,
  totalStrokes,
} from "@/utils/scoring";

function shareText(round: Round): string {
  const holes = round.holes;
  const parts = [
    `I shot ${totalStrokes(holes)} (${formatToPar(toPar(holes))}) at ${round.courseName} on ${formatDayDate(round.playedOn)}`,
  ];
  const putts = totalPutts(holes);
  if (putts !== null) parts.push(`${putts} putts`);
  const fw = fairways(holes);
  if (fw.of) parts.push(`${fw.hit}/${fw.of} fairways`);
  return `${parts.join(", ")}. Tracked with TeeMetric ⛳`;
}

export default function RoundSummary() {
  const { colors, type, isDark, screenPadding, space } = useTheme();
  const insets = useSafeAreaInsets();
  const { id, done } = useLocalSearchParams<{ id: string; done?: string }>();
  const { getRound, loading } = useRounds();
  const round = getRound(id);

  const finish = () => router.dismissTo((done || "/stats") as Href);

  if (!round) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: screenPadding }}>
        <View style={{ flex: 1, justifyContent: "center", gap: space(2) }}>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>
              This round isn&apos;t saved on this phone.
            </Text>
          )}
        </View>
        <Button label="Done" onPress={finish} />
      </SafeAreaView>
    );
  }

  const holes = round.holes;
  const complete = isComplete(round);
  const putts = totalPutts(holes);
  const best = bestHole(holes);
  const insight = roundInsight(round);

  async function share() {
    try {
      await Share.share({ message: shareText(round!) });
    } catch {
      // The share sheet was closed or isn't available; nothing to do
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Light icons on the green header (dark icons in dark mode, where the green is lighter) */}
      <StatusBar style={isDark ? "dark" : "light"} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + space(2) }}
        bounces={false}
      >
        {/* Score header */}
        <View
          style={{
            backgroundColor: colors.primary,
            alignItems: "center",
            paddingTop: insets.top + space(4),
            paddingBottom: space(10),
            paddingHorizontal: screenPadding,
            gap: space(0.5),
          }}
        >
          <Text style={[type.body, { color: colors.onPrimary, opacity: 0.8, fontSize: 18 }]}>
            {complete ? "Round complete" : `Round saved · thru ${scoredHoles(holes).length}`}
          </Text>
          <Text
            accessibilityLabel={`Score ${totalStrokes(holes)}`}
            style={{ color: colors.onPrimary, fontSize: 96, lineHeight: 112, fontWeight: "800" }}
          >
            {totalStrokes(holes)}
          </Text>
          <Text
            style={[type.body, { color: colors.onPrimary, fontSize: 18, textAlign: "center" }]}
            numberOfLines={2}
          >
            {formatToPar(toPar(holes))} • {round.courseName}
          </Text>
          <Text style={[type.body, { color: colors.onPrimary, opacity: 0.8 }]}>
            {formatDayDate(round.playedOn)} • {holesLabel(round.holesPlayed)}
          </Text>
        </View>

        {/* Stat cards overlap the header, as in the mockup */}
        <View
          style={{
            flex: 1,
            paddingHorizontal: screenPadding,
            marginTop: -space(7),
            gap: space(1.5),
          }}
        >
          <View style={{ flexDirection: "row", gap: space(1.5) }}>
            <Stat value={formatRatio(fairways(holes))} label="Fairways" />
            <Stat value={formatRatio(greens(holes))} label="Greens in reg." />
          </View>
          <View style={{ flexDirection: "row", gap: space(1.5) }}>
            <Stat value={putts === null ? "–" : String(putts)} label="Putts" />
            <Stat value={best ? `${best.name} #${best.hole.number}` : "–"} label="Best hole" />
          </View>

          {insight && (
            <View style={{ marginTop: space(1.5) }}>
              <InsightCard text={insight} />
            </View>
          )}

          <View style={{ marginTop: "auto", paddingTop: space(3), gap: space(1.5) }}>
            <Button label="Share Round" variant="secondary" icon="share-outline" onPress={share} />
            <Button label="Done" onPress={finish} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
