// Round History (mockup-11-round-history.png). Every round saved on this phone, newest first,
// grouped by month, with All / 18 holes / 9 holes filters.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, SectionList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BackHeader from "@/components/BackHeader";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import RoundRow from "@/components/RoundRow";
import { useRounds } from "@/services/rounds";
import { useTheme } from "@/theme";
import type { Round } from "@/types/round";
import { formatDayDate, formatMonth } from "@/utils/date";
import { roundDetail, totalStrokes } from "@/utils/scoring";

type Filter = "all" | "18" | "9";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "18", label: "18 holes" },
  { key: "9", label: "9 holes" },
];

/** Rounds are already newest first, so each month's rounds sit together */
function byMonth(rounds: Round[]) {
  const sections: { title: string; data: Round[] }[] = [];
  for (const round of rounds) {
    const title = formatMonth(round.playedOn);
    const last = sections[sections.length - 1];
    if (last?.title === title) last.data.push(round);
    else sections.push({ title, data: [round] });
  }
  return sections;
}

export default function RoundHistory() {
  const { colors, type, screenPadding, space } = useTheme();
  const { rounds, loading } = useRounds();
  const [filter, setFilter] = useState<Filter>("all");

  const shown = rounds.filter(
    (r) => filter === "all" || (filter === "18") === (r.holesPlayed === "18"),
  );
  const count = rounds.length;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: screenPadding, paddingTop: space(1), gap: space(1) }}>
        <BackHeader title="Round History" fallback="/stats" />
        <Text style={[type.body, { color: colors.muted, textAlign: "center", fontSize: 17 }]}>
          {count} round{count === 1 ? "" : "s"} saved on this phone
        </Text>
        <View style={{ flexDirection: "row", gap: space(1), marginTop: space(1) }}>
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              selected={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ paddingVertical: space(6) }} />
      ) : (
        <SectionList
          sections={byMonth(shown)}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: screenPadding, paddingTop: space(1), gap: space(1.5) }}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text
              accessibilityRole="header"
              style={[type.heading, { color: colors.text, marginTop: space(1.5) }]}
            >
              {section.title}
            </Text>
          )}
          renderItem={({ item }) => (
            <RoundRow
              course={item.courseName}
              date={formatDayDate(item.playedOn)}
              holes={item.holes.length}
              detail={roundDetail(item)}
              score={totalStrokes(item.holes)}
              onPress={() =>
                router.push({ pathname: "/stats/round/[id]", params: { id: item.id } })
              }
            />
          )}
          ListEmptyComponent={
            <View style={{ alignItems: "center", gap: space(1), paddingVertical: space(5) }}>
              <Ionicons name="golf-outline" size={32} color={colors.muted} />
              <Text style={[type.heading, { color: colors.text }]}>
                {count === 0 ? "No rounds yet" : "No rounds match"}
              </Text>
              <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>
                {count === 0
                  ? "Rounds you add or play are saved here."
                  : `You haven't saved any ${filter}-hole rounds.`}
              </Text>
              {count === 0 && (
                <Button
                  label="Add a round"
                  icon="add"
                  onPress={() => router.push("/stats/edit")}
                  style={{ alignSelf: "stretch", marginTop: space(1) }}
                />
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
