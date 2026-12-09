// Home (mockup-03-home.png, dark: mockup-15-home-dark.png)
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import RoundRow from "@/components/RoundRow";
import Stat from "@/components/Stat";
import { useNearestTrackedCourse } from "@/hooks/useNearestTrackedCourse";
import { useRounds } from "@/services/rounds";
import { useSession } from "@/services/session";
import { useTheme } from "@/theme";
import { useProfile } from "@/services/profile";
import { formatShortDate } from "@/utils/date";
import { formatDistance } from "@/utils/distance";
import { formatNumber, roundDetail, summarizeRounds, totalStrokes } from "@/utils/scoring";

const RECENT_COUNT = 3;

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning,";
  if (hour < 18) return "Good afternoon,";
  return "Good evening,";
}

export default function Home() {
  const { colors, type, radius, screenPadding, space } = useTheme();
  const { user } = useSession();
  const { profile } = useProfile();
  const nearest = useNearestTrackedCourse();

  const displayName =
    profile?.display_name ??
    user?.name ??
    "Golfer";

  const name =
    displayName.trim().split(/\s+/)[0] ||
    "Golfer";

  const handicap = profile?.handicap ?? null;

  const handicapLabel =
    handicap === null
      ? "Handicap not set"
      : handicap < 0
        ? `Handicap +${Math.abs(handicap).toFixed(1)}`
        : `Handicap ${handicap.toFixed(1)}`;
  const { rounds } = useRounds();
  const summary = summarizeRounds(rounds);
  const pct = (value: number | null) => (value === null ? "–" : `${Math.round(value)}%`);
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: space(2) }}>
        {/* Header */}
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View style={{ flex: 1, gap: space(0.5) }}>
            <Text style={[type.subtitle, { color: colors.muted }]}>{greeting()}</Text>
            <Text style={[type.display, { color: colors.text }]} numberOfLines={1}>
              {name}
            </Text>
          </View>
          <Pressable
            onPress={() => router.navigate("/profile")}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            style={({ pressed }) => ({
              opacity: pressed ? 0.7 : 1,
            })}
          >
            {/* Open the user's profile */}
            <Avatar
              name={displayName}
              size={48}
              onPress={() => router.navigate("/profile")}
            />
          </Pressable>
        </View>

        <View
          style={{
            alignSelf: "flex-start",
            paddingHorizontal: space(2),
            paddingVertical: space(1),
            borderRadius: radius.pill,
            backgroundColor: colors.skyTint,
          }}
        >
          <Text
            style = {[type.label, { color: colors.skyText }, ]}>{handicapLabel}
          </Text>
        </View>

        {/* Start round card */}
        <View
          style={{
            padding: space(3),
            gap: space(1),
            borderRadius: radius.xl,
            backgroundColor: colors.primary,
          }}
        >
          <Text style={[type.title, { color: colors.onPrimary }]}>Ready to play?</Text>
          <Text style={[type.body, { color: colors.onPrimary, opacity: 0.85 }]}>
            {nearest
              ? `${nearest.name} is ${formatDistance(nearest.meters)} away`
              : "Find a course near you and track every shot."}
          </Text>
          <Button
            label="Start Round"
            variant="accent"
            onPress={() => router.push("/play")}
            style={{ marginTop: space(3) }}
          />
        </View>

        {/* Stats */}
        <Text style={[type.sectionTitle, { color: colors.text, marginTop: space(1) }]}>
          Your stats
        </Text>
        <View style={{ flexDirection: "row", gap: space(1.5) }}>
          <Stat value={formatNumber(summary.avgScore)} label="Avg score" />
          <Stat value={pct(summary.fairwayPct)} label="Fairways" />
          <Stat value={formatNumber(summary.avgPutts)} label="Putts / rd" />
        </View>

        {/* Recent rounds */}
        <Text style={[type.sectionTitle, { color: colors.text, marginTop: space(1) }]}>
          Recent rounds
        </Text>
        <View style={{ gap: space(1.5) }}>
          {rounds.length === 0 ? (
            <Text style={[type.body, { color: colors.muted }]}>
              No rounds yet. Rounds you play or add show here.
            </Text>
          ) : (
            rounds
              .slice(0, RECENT_COUNT)
              .map((r) => (
                <RoundRow
                  key={r.id}
                  course={r.courseName}
                  date={formatShortDate(r.playedOn)}
                  holes={r.holes.length}
                  detail={roundDetail(r)}
                  score={totalStrokes(r.holes)}
                  onPress={() =>
                    router.push({ pathname: "/stats/round/[id]", params: { id: r.id } })
                  }
                />
              ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
