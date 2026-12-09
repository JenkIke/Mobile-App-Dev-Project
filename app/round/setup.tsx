// Round Setup (mockup-05-round-setup.png). Shows the chosen course's holes, par and length, and
// Tee Off starts the round on hole 1. Places with more than one course (e.g. McCall Lake's 18 and
// par 3) get a chip for each, and 18-hole courses can be played as 18, the front 9 or the back 9.
// courseId "test" builds a short test course where you are standing, for trying hole tracking
// away from a golf course. Tees and players aren't chosen (see SCOPE_CHANGES.md).
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import CourseOverviewMap from "@/components/CourseOverviewMap";
import { useLiveLocation } from "@/hooks/useLiveLocation";
import {
  courseHoleData,
  MAP_ATTRIBUTION,
  playedLayout,
  TEST_COURSE_ID,
  testCourse,
} from "@/services/courseHoles";
import { useUnits } from "@/services/profile";
import { useRound } from "@/services/round";
import { useTheme } from "@/theme";
import type { HolesPlayed } from "@/types/round";
import { formatYards, pathYards } from "@/utils/distance";
import { holesLabel } from "@/utils/scoring";

const HOLE_CHOICES: HolesPlayed[] = ["18", "front9", "back9"];

type Params = {
  courseId: string;
  name: string;
  address?: string;
  latitude?: string;
  longitude?: string;
};

export default function RoundSetup() {
  const { colors, course, type, radius, shadow, screenPadding, space } = useTheme();
  const { courseId, name, address } = useLocalSearchParams<Params>();
  const { start, startCourse } = useRound();
  const unit = useUnits();
  // Also gets GPS going before the first hole
  const live = useLiveLocation();
  const isTest = courseId === TEST_COURSE_ID;
  const holeData = courseHoleData(courseId);
  const [layoutIndex, setLayoutIndex] = useState(0);
  const [holesChoice, setHolesChoice] = useState<HolesPlayed>("18");
  const fullLayout = isTest
    ? live.position && testCourse(live.position)
    : (holeData?.layouts[layoutIndex] ?? null);
  // Only 18-hole courses can be split into nines
  const canPickNine = !isTest && fullLayout?.holes.length === 18;
  const holesPlayed: HolesPlayed = canPickNine ? holesChoice : "18";
  const layout = fullLayout && playedLayout(fullLayout, holesPlayed);
  const par = layout?.holes.reduce((sum, h) => sum + (h.par ?? 0), 0) ?? 0;
  const yards = layout?.holes.reduce((sum, h) => sum + pathYards(h.path), 0) ?? 0;

  function teeOff() {
    if (!layout) return;
    if (isTest) startCourse(layout);
    else if (!start(layout.placeId, layoutIndex, holesPlayed)) return;
    const first = layout.holes[0].number;
    // Replace setup, so back from the first hole doesn't return here
    router.replace({ pathname: "/round/hole/[number]", params: { number: String(first) } });
  }

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/play"));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: screenPadding, gap: space(3) }}>
        {/* Header: back arrow and centred title, as in the mockup */}
        <View style={{ flexDirection: "row", alignItems: "center", height: 48 }}>
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{ width: 48, height: 48, justifyContent: "center", marginLeft: -4 }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text
            accessibilityRole="header"
            style={[type.sectionTitle, { flex: 1, textAlign: "center", color: colors.text }]}
          >
            Round Setup
          </Text>
          <View style={{ width: 48 }} />
        </View>

        {/* Course */}
        <View
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              gap: space(2),
              padding: space(1.5),
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
            },
            shadow,
          ]}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radius.sm,
              backgroundColor: course.fairway,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="golf" size={28} color={course.pin} />
          </View>
          <View style={{ flex: 1, gap: space(0.5) }}>
            <Text style={[type.heading, { color: colors.text }]} numberOfLines={2}>
              {name ?? "Golf course"}
            </Text>
            {layout ? (
              <Text style={[type.body, { color: colors.muted }]}>
                {layout.holes.length} holes • Par {par} • {formatYards(yards, unit)}
              </Text>
            ) : (
              !!address && (
                <Text style={[type.caption, { color: colors.muted }]} numberOfLines={2}>
                  {address}
                </Text>
              )
            )}
          </View>
        </View>

        {holeData && holeData.layouts.length > 1 && (
          <View style={{ gap: space(1) }}>
            <Text style={[type.overline, { color: colors.muted }]}>Course</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: "row", gap: space(1) }}>
                {holeData.layouts.map((l, i) => (
                  <Chip
                    key={l.name}
                    label={l.name}
                    selected={i === layoutIndex}
                    onPress={() => setLayoutIndex(i)}
                  />
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {canPickNine && (
          <View style={{ gap: space(1) }}>
            <Text style={[type.overline, { color: colors.muted }]}>Holes</Text>
            <View style={{ flexDirection: "row", gap: space(1) }}>
              {HOLE_CHOICES.map((choice) => (
                <Chip
                  key={choice}
                  label={holesLabel(choice)}
                  selected={choice === holesChoice}
                  onPress={() => setHolesChoice(choice)}
                />
              ))}
            </View>
          </View>
        )}

        <View
          style={{
            flexDirection: "row",
            gap: space(1.5),
            padding: space(2),
            borderRadius: radius.lg,
            backgroundColor: colors.skyTint,
          }}
        >
          <Ionicons name="information-circle-outline" size={20} color={colors.skyText} />
          <Text style={[type.body, { flex: 1, color: colors.skyText }]}>
            {isTest
              ? live.denied
                ? "Turn on location to use the test course."
                : !layout
                  ? "Finding your GPS position…"
                  : "Three short holes start where you are standing: 30 m north, then 40 m and 40 m back round in a loop. Long-press the map on a hole to move its pin. Go outside for the best GPS."
              : layout
                ? "On each hole, tap Mark Shot where your ball is. TeeMetric draws the line to the pin, shows the distance left and suggests a club from your bag."
                : "Hole tracking isn't available for this course yet."}
          </Text>
        </View>

        {/* Every hole on the course, so the golfer can see the layout before teeing off */}
        {layout && (
          <View style={{ flex: 1, minHeight: 180, marginTop: -space(1) }}>
            {/* Keyed on the nine so the map refits when switching between front and back */}
            <CourseOverviewMap key={holesPlayed} layout={layout} />
          </View>
        )}

        {holeData && (
          <Pressable
            onPress={() => Linking.openURL(holeData.overpassTurbo)}
            accessibilityRole="link"
            accessibilityLabel="View the hole map in Overpass Turbo"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: space(1),
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="map-outline" size={18} color={colors.primary} />
            <Text style={[type.label, { color: colors.primary }]}>
              View holes in Overpass Turbo
            </Text>
            <Ionicons name="open-outline" size={14} color={colors.primary} />
          </Pressable>
        )}
        {holeData && (
          <Text style={[type.caption, { color: colors.muted, marginTop: -space(2) }]}>
            {MAP_ATTRIBUTION}
          </Text>
        )}

        <Button
          label={isTest && !layout && !live.denied ? "Finding GPS" : "Tee Off"}
          icon="flag"
          disabled={!layout}
          onPress={teeOff}
          style={{ marginTop: layout ? 0 : "auto" }}
        />
      </View>
    </SafeAreaView>
  );
}
