// Stats (mockup-13-stats.png). Score, putts and club distance trends from the rounds saved on this
// phone, a rule-based caddie insight, and the latest rounds with a link to Round History.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import InsightCard from "@/components/InsightCard";
import LineChart from "@/components/LineChart";
import RoundRow from "@/components/RoundRow";
import Stat from "@/components/Stat";
import { useBag } from "@/services/bag";
import { clubById } from "@/services/clubs";
import { useUnits } from "@/services/profile";
import { useRounds } from "@/services/rounds";
import { useTheme } from "@/theme";
import type { Round } from "@/types/round";
import { CLUB_STATS_ROUNDS, clubDistances, MIN_MEASURED_SHOTS } from "@/utils/clubStats";
import { formatShortDate } from "@/utils/date";
import { formatYards, fromYards, unitName } from "@/utils/distance";
import {
  formatNumber,
  roundDetail,
  statsInsight,
  summarizeRounds,
  totalPutts,
  totalStrokes,
  type StatsSummary,
} from "@/utils/scoring";

type Tab = "score" | "putts" | "clubs";

const TABS: { key: Tab; label: string }[] = [
  { key: "score", label: "Score" },
  { key: "putts", label: "Putts" },
  { key: "clubs", label: "Club distance" },
];

const RECENT_COUNT = 3;

const pctText = (value: number | null) => (value === null ? "–" : `${Math.round(value)}%`);

export default function Stats() {
  const { colors, type, radius, shadow, screenPadding, space } = useTheme();
  const { rounds, loading } = useRounds();
  const unit = useUnits();
  const [tab, setTab] = useState<Tab>("score");

  const summary = summarizeRounds(rounds);
  const insight = statsInsight(rounds, unit);
  const n = summary.rounds.length;
  const subtitle =
    n === 0
      ? `${rounds.length} round${rounds.length === 1 ? "" : "s"} saved on this phone`
      : `Your last ${n === 1 ? "" : `${n} `}${summary.holes === 9 ? "9-hole " : ""}round${n === 1 ? "" : "s"}`;

  const card = [
    {
      padding: space(2.5),
      gap: space(2),
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
    },
    shadow,
  ];

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: space(2) }}>
        <View style={{ gap: space(0.5) }}>
          <Text accessibilityRole="header" style={[type.title, { color: colors.text }]}>
            Stats
          </Text>
          {!loading && rounds.length > 0 && (
            <Text style={[type.subtitle, { color: colors.muted }]}>{subtitle}</Text>
          )}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ paddingVertical: space(6) }} />
        ) : rounds.length === 0 ? (
          <View style={[card, { alignItems: "center", paddingVertical: space(5) }]}>
            <Ionicons name="stats-chart-outline" size={36} color={colors.muted} />
            <Text style={[type.heading, { color: colors.text }]}>No rounds yet</Text>
            <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>
              Add a round you&apos;ve played to see your scores, putts and trends here.
            </Text>
            <Button
              label="Add a round"
              icon="add"
              onPress={() => router.push("/stats/edit")}
              style={{ alignSelf: "stretch", marginTop: space(1) }}
            />
          </View>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: space(1) }}
            >
              {TABS.map((t) => (
                <Chip
                  key={t.key}
                  label={t.label}
                  selected={tab === t.key}
                  onPress={() => setTab(t.key)}
                />
              ))}
            </ScrollView>

            {tab === "score" && <ScoreTab summary={summary} />}
            {tab === "putts" && <PuttsTab summary={summary} />}
            {tab === "clubs" && <ClubsTab />}

            {insight && <InsightCard text={insight} footnote="Based on your saved rounds." />}

            <RecentRounds rounds={rounds} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ChartCard({
  label,
  value,
  note,
  noteGood,
  children,
}: {
  label: string;
  value: string;
  note?: string;
  noteGood?: boolean;
  children: ReactNode;
}) {
  const { colors, type, radius, shadow, space } = useTheme();
  return (
    <View
      style={[
        {
          padding: space(2.5),
          gap: space(2),
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
        },
        shadow,
      ]}
    >
      <View>
        <Text style={[type.body, { color: colors.muted }]}>{label}</Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: space(1) }}>
          <Text style={[type.score, { color: colors.primary }]}>{value}</Text>
          {!!note && (
            <Text
              style={[
                type.body,
                { flex: 1, textAlign: "right", color: noteGood ? colors.success : colors.muted },
              ]}
            >
              {note}
            </Text>
          )}
        </View>
      </View>
      {children}
    </View>
  );
}

function EmptyChart({ text }: { text: string }) {
  const { colors, type, space } = useTheme();
  return (
    <Text style={[type.body, { color: colors.muted, paddingVertical: space(2) }]}>{text}</Text>
  );
}

function chartLabels(count: number) {
  return count > 1 ? { startLabel: `${count} rounds ago`, endLabel: "Latest" } : {};
}

function ScoreTab({ summary }: { summary: StatsSummary }) {
  const { space } = useTheme();
  const { rounds, monthChange } = summary;
  const change = monthChange === null || Math.abs(monthChange) < 0.05 ? null : monthChange;

  return (
    <>
      <ChartCard
        label="Average score"
        value={formatNumber(summary.avgScore)}
        note={
          change === null
            ? undefined
            : `${formatNumber(Math.abs(change))} ${change < 0 ? "better" : "worse"} than last month`
        }
        noteGood={change !== null && change < 0}
      >
        {rounds.length ? (
          <LineChart
            points={rounds.map((r) => ({
              value: totalStrokes(r.holes),
              label: formatShortDate(r.playedOn),
            }))}
            {...chartLabels(rounds.length)}
          />
        ) : (
          <EmptyChart text="Finish scoring every hole of a round to see your score trend." />
        )}
      </ChartCard>

      <View style={{ flexDirection: "row", gap: space(1.5) }}>
        <Stat value={formatNumber(summary.bestScore)} label="Best round" />
        <Stat value={formatNumber(summary.avgPutts)} label="Putts / rd" />
        <Stat value={pctText(summary.fairwayPct)} label="Fairways" />
      </View>
    </>
  );
}

function PuttsTab({ summary }: { summary: StatsSummary }) {
  const { space } = useTheme();
  const puttRounds = summary.rounds.filter((r: Round) => r.holes.every((h) => h.putts !== null));

  return (
    <>
      <ChartCard label="Putts per round" value={formatNumber(summary.avgPutts)}>
        {puttRounds.length ? (
          <LineChart
            points={puttRounds.map((r) => ({
              value: totalPutts(r.holes) ?? 0,
              label: formatShortDate(r.playedOn),
            }))}
            {...chartLabels(puttRounds.length)}
          />
        ) : (
          <EmptyChart text="Record putts on every hole of a round to see your putting trend." />
        )}
      </ChartCard>

      <View style={{ flexDirection: "row", gap: space(1.5) }}>
        <Stat value={formatNumber(summary.puttsPerHole, 2)} label="Putts / hole" />
        <Stat value={pctText(summary.threePuttPct)} label="3-putts" />
        <Stat value={pctText(summary.girPct)} label="Greens (GIR)" />
      </View>
    </>
  );
}

/**
 * How far each club in the bag goes: the GPS average from marked shots once a club has enough of
 * them (MIN_MEASURED_SHOTS), otherwise the carry entered in My Bag.
 */
function ClubsTab() {
  const { colors, type, radius, space } = useTheme();
  const { clubs } = useBag();
  const { rounds } = useRounds();
  const unit = useUnits();
  const measured = useMemo(() => clubDistances(rounds), [rounds]);

  const rows = clubs
    .map((c) => {
      const gps = measured[c.clubId];
      if (gps && gps.shots >= MIN_MEASURED_SHOTS)
        return { clubId: c.clubId, yds: gps.avgYds, source: `GPS, ${gps.shots} shots` };
      if (c.carryYds) return { clubId: c.clubId, yds: c.carryYds, source: "My Bag" };
      return null;
    })
    .filter((r): r is { clubId: string; yds: number; source: string } => r !== null);
  const longest = Math.max(0, ...rows.map((r) => r.yds));

  return (
    <ChartCard label="Longest club" value={longest ? formatYards(longest, unit) : "–"}>
      {rows.length === 0 ? (
        <>
          <EmptyChart text="Pick your club when you mark shots, or add carry distances in My Bag, to compare clubs here." />
          <Button label="Go to My Bag" variant="secondary" onPress={() => router.push("/bag")} />
        </>
      ) : (
        <View style={{ gap: space(1.5) }}>
          {rows.map((r) => {
            const name = clubById(r.clubId)?.name ?? r.clubId;
            return (
              <View
                key={r.clubId}
                accessible
                accessibilityLabel={`${name}: ${fromYards(r.yds, unit)} ${unitName(unit)}, from ${r.source}`}
                style={{ flexDirection: "row", alignItems: "center", gap: space(1.5) }}
              >
                <View style={{ width: 88 }}>
                  <Text style={[type.label, { color: colors.text }]} numberOfLines={1}>
                    {name}
                  </Text>
                  <Text style={[type.micro, { color: colors.muted }]} numberOfLines={1}>
                    {r.source}
                  </Text>
                </View>
                <View
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: radius.pill,
                    backgroundColor: colors.tint,
                  }}
                >
                  <View
                    style={{
                      width: `${(r.yds / longest) * 100}%`,
                      height: 8,
                      borderRadius: radius.pill,
                      backgroundColor: colors.primary,
                    }}
                  />
                </View>
                <Text style={[type.body, { width: 64, textAlign: "right", color: colors.text }]}>
                  {formatYards(r.yds, unit)}
                </Text>
              </View>
            );
          })}
          <Text style={[type.caption, { color: colors.muted }]}>
            GPS averages come from your last {CLUB_STATS_ROUNDS} tracked rounds and include roll.
            Clubs with fewer than {MIN_MEASURED_SHOTS} marked shots use the carry from My Bag.
          </Text>
        </View>
      )}
    </ChartCard>
  );
}

function RecentRounds({ rounds }: { rounds: Round[] }) {
  const { colors, type, space } = useTheme();
  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: space(1) }}>
        <Text
          accessibilityRole="header"
          style={[type.sectionTitle, { flex: 1, color: colors.text }]}
        >
          Recent rounds
        </Text>
        <Pressable
          onPress={() => router.push("/stats/history")}
          accessibilityRole="link"
          style={{ minHeight: 48, justifyContent: "center", paddingLeft: space(2) }}
        >
          <Text style={[type.label, { color: colors.skyText }]}>See all</Text>
        </Pressable>
      </View>

      <View style={{ gap: space(1.5) }}>
        {rounds.slice(0, RECENT_COUNT).map((r) => (
          <RoundRow
            key={r.id}
            course={r.courseName}
            date={formatShortDate(r.playedOn)}
            holes={r.holes.length}
            detail={roundDetail(r)}
            score={totalStrokes(r.holes)}
            onPress={() => router.push({ pathname: "/stats/round/[id]", params: { id: r.id } })}
          />
        ))}
      </View>

      <Button
        label="Add a round"
        variant="secondary"
        icon="add"
        onPress={() => router.push("/stats/edit")}
      />
    </>
  );
}
