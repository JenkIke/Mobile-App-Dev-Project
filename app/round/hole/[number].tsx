// Hole View (mockup-06-hole-view.png). Satellite map of the hole with live GPS. The golfer taps
// Mark Shot where their ball is: the app draws the line to the pin, shows the distance left and
// suggests a club from their bag (tap it to see why). Each new mark also shows how far the last
// shot went. On a dogleg the distances follow the hole: straight to the corner, then on to the pin.
// On the green, "In the hole" records the last stroke and finishes the hole. A hole has to be
// holed (or picked up for an X) before moving on to the next one.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { SlideInLeft, SlideOutLeft } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "@/components/Button";
import ConfirmDialog, { type DialogSpec } from "@/components/ConfirmDialog";
import HoleMap, { type SimulateMode } from "@/components/HoleMap";
import { useLiveLocation } from "@/hooks/useLiveLocation";
import { useBag } from "@/services/bag";
import { useUnits } from "@/services/profile";
import { isOnGreen, MAP_ATTRIBUTION, routeToPin, TEST_COURSE_ID } from "@/services/courseHoles";
import { holeStats, isHoled, shotCount, toSavedRound, useRound } from "@/services/round";
import { useRounds } from "@/services/rounds";
import { useTheme, withAlpha } from "@/theme";
import { explainSuggestion, suggestClub } from "@/utils/clubSuggestion";
import {
  distanceMeters,
  formatMetersAs,
  formatYards,
  fromYards,
  pathYards,
  unitName,
  yardsBetween,
  type LatLng,
} from "@/utils/distance";
import { formatToPar, scoreName } from "@/utils/scoring";

/** Farther than this from the pin, the golfer isn't on this hole yet */
const ON_HOLE_M = 1000;
/** GPS worse than this (metres) is flagged as weak */
const WEAK_GPS_M = 15;

export default function HoleView() {
  const { colors, type, radius, screenPadding, space, shadow } = useTheme();
  const { number } = useLocalSearchParams<{ number: string }>();
  const {
    course,
    shots,
    pickedUp,
    simulated,
    setSimulated,
    markShot,
    undoShot,
    pickUp,
    movePin,
    end,
  } = useRound();
  const { saveRound } = useRounds();
  const [saving, setSaving] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [showGreen, setShowGreen] = useState(false);
  const [tapMode, setTapMode] = useState<SimulateMode>(null);
  const [dialog, setDialog] = useState<DialogSpec | null>(null);
  const insets = useSafeAreaInsets();
  const { clubs } = useBag();
  const unit = useUnits();
  const gps = useLiveLocation();
  // Testing: with Simulate on, "you" are wherever you last tapped the map, not where the GPS says
  const live = simulated ? { position: simulated, accuracy: 3, denied: false } : gps;

  const holeNumber = Number(number);
  const holes = course?.holes ?? [];
  const index = holes.findIndex((h) => h.number === holeNumber);
  const hole = index >= 0 ? holes[index] : null;
  const holeShots = useMemo(() => shots[holeNumber] ?? [], [shots, holeNumber]);
  const lastShot = holeShots[holeShots.length - 1];

  const onHole = !!(hole && live.position && distanceMeters(live.position, hole.pin) < ON_HOLE_M);

  // Distances to the green from where the golfer is standing; before they reach the hole,
  // from their last marked shot, or from the tee
  const greenFrom: LatLng | null = hole
    ? onHole && live.position
      ? live.position
      : (lastShot ?? hole.tee)
    : null;
  const greenDistances = useMemo(() => {
    if (!hole || !greenFrom) return null;
    const center = yardsBetween(greenFrom, hole.pin);
    if (!hole.green) return { front: null, center, back: null, frontPoint: null, backPoint: null };
    // Front = the nearest edge of the green from here, back = the farthest
    let frontPoint = hole.green[0];
    let backPoint = hole.green[0];
    for (const p of hole.green) {
      if (distanceMeters(greenFrom, p) < distanceMeters(greenFrom, frontPoint)) frontPoint = p;
      if (distanceMeters(greenFrom, p) > distanceMeters(greenFrom, backPoint)) backPoint = p;
    }
    return {
      front: yardsBetween(greenFrom, frontPoint),
      center,
      back: yardsBetween(greenFrom, backPoint),
      frontPoint,
      backPoint,
    };
  }, [hole, greenFrom]);

  // The caddie works from the ball: the last marked shot, else where the golfer is, else the tee
  const ball: LatLng | null = hole ? (lastShot ?? (onHole ? live.position : hole.tee)) : null;
  const toPin = hole && ball ? yardsBetween(ball, hole.pin) : null;
  // On a dogleg: straight to the corner first, then on to the pin
  const route = useMemo(() => (hole && ball ? routeToPin(ball, hole) : null), [hole, ball]);
  const dogleg =
    route && route.length > 2
      ? {
          toBend: yardsBetween(route[0], route[1]),
          after: pathYards(route.slice(1)),
          total: pathYards(route),
        }
      : null;
  // The club for the next straight shot: to the corner on a dogleg, else to the pin
  const shotYds = dogleg ? dogleg.toBend : toPin;
  const suggestion = shotYds != null ? suggestClub(shotYds, clubs) : null;

  function goToHole(n: number) {
    router.replace({ pathname: "/round/hole/[number]", params: { number: String(n) } });
  }

  function leaveRound() {
    end();
    router.dismissTo("/play");
  }

  /** Saves the round (one stroke per marked shot) and shows the Round Summary */
  async function saveAndFinish() {
    if (!course) return;
    const round = toSavedRound(course, shots, pickedUp);
    setSaving(true);
    try {
      await saveRound(round);
    } catch (e) {
      setSaving(false);
      setDialog({
        title: "Couldn't save the round",
        message: e instanceof Error ? e.message : "Try again.",
        actions: [{ label: "OK", onPress: () => {}, variant: "primary" }],
      });
      return;
    }
    router.replace({ pathname: "/round/summary", params: { id: round.id, done: "/play" } });
    end();
  }

  function confirmEnd() {
    const total = shotCount(shots);
    if (total === 0) {
      setDialog({
        title: "End round?",
        message: "You haven't marked any shots, so nothing will be saved.",
        actions: [
          { label: "Keep playing", onPress: () => {}, variant: "primary" },
          { label: "End round", onPress: leaveRound, variant: "danger" },
        ],
      });
      return;
    }
    const unplayed = (course?.holes ?? []).filter((h) => !shots[h.number]?.length).length;
    setDialog({
      title: "Finish round?",
      message:
        `You've marked ${total} ${total === 1 ? "shot" : "shots"}. Each marked shot counts as one stroke.` +
        (unplayed ? ` ${unplayed} ${unplayed === 1 ? "hole has" : "holes have"} no shots.` : ""),
      actions: [
        { label: "Save round", onPress: saveAndFinish, variant: "primary" },
        { label: "Keep playing", onPress: () => {} },
        { label: "Discard round", onPress: leaveRound, variant: "danger" },
      ],
    });
  }

  function mark() {
    if (!live.position) {
      setDialog({
        title: "Waiting for GPS",
        message: "Your position isn't known yet. Try again in a moment.",
        actions: [{ label: "OK", onPress: () => {}, variant: "primary" }],
      });
      return;
    }
    markShot(holeNumber, {
      ...live.position,
      accuracy: live.accuracy,
      time: Date.now(),
    });
  }

  /**
   * Moves on to the next hole (or finishes the round). Only a finished hole can be left: if the
   * ball isn't in yet, the golfer can keep playing or pick up and take an X.
   */
  function goNext() {
    if (!hole) return;
    const done = isHoled(holeShots) || !!pickedUp[hole.number];
    const onward = () => (next ? goToHole(next.number) : confirmEnd());
    if (done) {
      onward();
      return;
    }
    setDialog({
      title: `Hole ${hole.number} isn't finished`,
      message:
        "Tap In the hole when your ball goes in. To move on without holing out, pick up and take an X: " +
        "it counts as a double bogey, or one more than the shots you've marked if that's higher.",
      actions: [
        { label: "Keep playing", onPress: () => {}, variant: "primary" },
        {
          label: next ? `Take an X, go to Hole ${next.number}` : "Take an X",
          onPress: () => {
            pickUp(hole.number);
            if (next) goToHole(next.number);
          },
          variant: "danger",
        },
      ],
    });
  }

  /** The stroke from where the golfer stands went in: record it and finish the hole */
  function holeOut() {
    if (!hole) return;
    const from = live.position ?? hole.pin;
    markShot(holeNumber, {
      latitude: from.latitude,
      longitude: from.longitude,
      accuracy: live.accuracy,
      time: Date.now(),
      holed: true,
    });
  }

  if (!course || !hole) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: screenPadding }}>
        <View style={{ flex: 1, justifyContent: "center", gap: space(2) }}>
          <Text style={[type.title, { color: colors.text }]}>No round in progress</Text>
          <Text style={[type.body, { color: colors.muted }]}>
            Start a round from the Play tab on a course that supports hole tracking.
          </Text>
          <Button label="Back to courses" onPress={() => router.dismissTo("/play")} />
        </View>
      </SafeAreaView>
    );
  }

  const isTest = course.placeId === TEST_COURSE_ID;
  // Simulating a walk round the course is for testing: development builds and the test course
  const canSimulate = __DEV__ || isTest;

  /**
   * Testing: the highlighted button decides what a tap on the map moves. Turning "you" on starts
   * the pretend golfer at the ball (or the tee); turning it off again goes back to real GPS.
   */
  function chooseTapMode(mode: SimulateMode) {
    if (!hole) return;
    if (mode === "me" && !simulated) setSimulated(lastShot ?? hole.tee);
    if (mode === null && tapMode === "me") setSimulated(null);
    setTapMode(mode);
  }
  const holed = isHoled(holeShots);
  const isX = !holed && !!pickedUp[hole.number];
  const done = holed || isX;
  const stats = holeStats(hole, holeShots);
  const onGreen = !done && !!live.position && isOnGreen(live.position, hole);
  const prev = holes[index - 1];
  const next = holes[index + 1];
  const weakGps = live.accuracy != null && live.accuracy > WEAK_GPS_M;
  const lastShotYds =
    holeShots.length >= 2
      ? yardsBetween(holeShots[holeShots.length - 2], holeShots[holeShots.length - 1])
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.heroBg }}>
      <StatusBar style="light" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.heroBg }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: screenPadding,
            paddingTop: space(1),
            paddingBottom: space(2),
          }}
        >
          <View style={{ flex: 1, gap: space(0.25) }}>
            <Text style={[type.display, { color: colors.onHero }]}>Hole {hole.number}</Text>
            <Text style={[type.subtitle, { color: colors.onHeroMuted }]}>
              {[hole.par && `Par ${hole.par}`, formatYards(pathYards(hole.path), unit), course.courseName]
                .filter(Boolean)
                .join("  •  ")}
            </Text>
          </View>
          <Pressable
            onPress={confirmEnd}
            accessibilityRole="button"
            accessibilityLabel="Round options"
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: radius.pill,
              backgroundColor: colors.heroSurface,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.onHero} />
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Map */}
      <View style={{ flex: 1 }}>
        <HoleMap
          hole={hole}
          shots={holeShots}
          position={live.position}
          route={done ? null : route}
          onLongPress={isTest ? (point) => movePin(hole.number, point) : undefined}
          simulate={
            canSimulate
              ? {
                  mode: tapMode,
                  setMode: chooseTapMode,
                  onTap: (point) =>
                    tapMode === "me" ? setSimulated(point) : movePin(hole.number, point),
                  simulated: !!simulated,
                }
              : undefined
          }
          greenEdges={
            showGreen && greenDistances?.frontPoint && greenDistances.backPoint
              ? {
                  front: greenDistances.frontPoint,
                  back: greenDistances.backPoint,
                  frontYds: greenDistances.front ?? 0,
                  backYds: greenDistances.back ?? 0,
                }
              : null
          }
        />

        {/* Yards to the back edge, middle (the pin) and front edge of the green, in a tab that
            slides out from the left edge. While it's open, the front and back points show on the
            map. */}
        {greenDistances &&
          (showGreen ? (
            <Animated.View
              key="green-open"
              entering={SlideInLeft.duration(200)}
              exiting={SlideOutLeft.duration(160)}
              style={[{ position: "absolute", top: space(2), left: 0 }, shadow]}
            >
              <Pressable
                onPress={() => setShowGreen(false)}
                accessibilityRole="button"
                accessibilityLabel={`To the green in ${unitName(unit)}: front ${greenDistances.front == null ? "unknown" : fromYards(greenDistances.front, unit)}, centre ${fromYards(greenDistances.center, unit)}, back ${greenDistances.back == null ? "unknown" : fromYards(greenDistances.back, unit)}`}
                accessibilityHint="Hides the green distances"
                accessibilityState={{ expanded: true }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space(1.5),
                  paddingVertical: space(1.5),
                  paddingLeft: space(2),
                  paddingRight: space(1),
                  borderTopRightRadius: radius.lg,
                  borderBottomRightRadius: radius.lg,
                  backgroundColor: colors.surface,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View style={{ gap: space(1) }}>
                  <Text style={[type.overline, { color: colors.primary }]}>To green</Text>
                  {(
                    [
                      ["Back", greenDistances.back, colors.text],
                      ["Center", greenDistances.center, colors.sky],
                      ["Front", greenDistances.front, colors.text],
                    ] as const
                  ).map(([labelText, yds, color]) =>
                    yds == null ? null : (
                      <View key={labelText}>
                        <Text style={[type.caption, { color: colors.muted }]}>{labelText}</Text>
                        <Text style={[type.title, { color, lineHeight: 30 }]}>
                          {fromYards(yds, unit)}
                        </Text>
                      </View>
                    ),
                  )}
                </View>
                <Ionicons name="chevron-back" size={20} color={colors.muted} />
              </Pressable>
            </Animated.View>
          ) : (
            <Animated.View
              key="green-closed"
              entering={SlideInLeft.duration(160)}
              style={{ position: "absolute", top: space(2), left: 0 }}
            >
              <Pressable
                onPress={() => setShowGreen(true)}
                accessibilityRole="button"
                accessibilityLabel="Show distances to the green"
                accessibilityState={{ expanded: false }}
                hitSlop={8}
                style={({ pressed }) => ({
                  alignItems: "center",
                  gap: space(0.25),
                  paddingVertical: space(1.5),
                  paddingHorizontal: space(1),
                  borderTopRightRadius: radius.lg,
                  borderBottomRightRadius: radius.lg,
                  backgroundColor: colors.overlay,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Ionicons name="flag-outline" size={16} color={colors.onMap} />
                <Ionicons name="chevron-forward" size={20} color={colors.onMap} />
              </Pressable>
            </Animated.View>
          ))}

        {/* GPS state */}
        <View
          style={{
            position: "absolute",
            top: space(2),
            right: space(2),
            flexDirection: "row",
            alignItems: "center",
            gap: space(0.75),
            paddingHorizontal: space(1.5),
            paddingVertical: space(0.75),
            borderRadius: radius.pill,
            backgroundColor: colors.overlay,
          }}
        >
          <Ionicons
            name={live.position ? "locate" : "locate-outline"}
            size={14}
            color={weakGps || !live.position ? colors.warning : colors.onMap}
          />
          <Text style={[type.caption, { color: weakGps ? colors.warning : colors.onMap }]}>
            {tapMode === "me"
              ? "Tap the map to move you"
              : tapMode === "flag"
                ? "Tap the map to move the flag"
                : simulated
                  ? "Simulated position"
                  : live.denied
                    ? "Location off"
                    : !live.position
                      ? "Finding GPS"
                      : `GPS ±${formatMetersAs(live.accuracy ?? 0, unit)}`}
          </Text>
        </View>

        {/* Hole arrows */}
        {prev && (
          <HoleArrow
            label={String(prev.number)}
            side="left"
            onPress={() => goToHole(prev.number)}
          />
        )}
        {next && <HoleArrow label={String(next.number)} side="right" onPress={goNext} />}

        <Text
          style={[
            type.micro,
            {
              position: "absolute",
              bottom: space(4.5),
              alignSelf: "center",
              color: withAlpha(colors.onMap, 0.8),
            },
          ]}
        >
          {isTest ? "Test course: use the flag button to move the pin" : MAP_ATTRIBUTION}
        </Text>
      </View>

      {/* Caddie panel */}
      <View
        style={{
          marginTop: -space(3),
          gap: space(1.5),
          padding: screenPadding,
          // Clear of the phone's navigation bar / home indicator
          paddingBottom: insets.bottom + space(2),
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          backgroundColor: colors.surfaceRaised,
        }}
      >
        {isX ? (
          <>
            <Text style={[type.overline, { color: colors.primary }]}>Picked up</Text>
            <Text style={[type.display, { color: colors.text }]}>X</Text>
            <Text style={[type.body, { color: colors.muted }]}>
              Counts as {Math.max(holeShots.length + 1, (hole.par ?? 4) + 2)} on your scorecard.
              Undo X to keep playing this hole.
            </Text>
          </>
        ) : holed ? (
          <>
            <Text style={[type.overline, { color: colors.primary }]}>Hole complete</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space(1.5) }}>
              <Text style={[type.display, { flex: 1, color: colors.text }]} numberOfLines={1}>
                Holed in {holeShots.length}
              </Text>
              {hole.par != null && (
                <View
                  style={{
                    paddingHorizontal: space(2),
                    paddingVertical: space(1),
                    borderRadius: radius.pill,
                    backgroundColor: colors.tint,
                  }}
                >
                  <Text style={[type.label, { color: colors.primary }]}>
                    {scoreName(holeShots.length, hole.par)} (
                    {formatToPar(holeShots.length - hole.par)})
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
          </>
        ) : (
          <>
            <Text style={[type.overline, { color: colors.primary }]}>Caddie suggests</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space(1.5) }}>
              <Pressable
                onPress={() => setShowWhy((v) => !v)}
                disabled={!suggestion}
                accessibilityRole="button"
                accessibilityLabel={
                  suggestion ? `${suggestion.name}. Why this club?` : "No suggestion yet"
                }
                accessibilityState={{ expanded: showWhy }}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space(1),
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text
                  style={[type.title, { flexShrink: 1, color: colors.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {suggestion?.name ?? "-"}
                </Text>
                {suggestion && (
                  <Ionicons
                    name={showWhy ? "information-circle" : "information-circle-outline"}
                    size={22}
                    color={colors.skyText}
                  />
                )}
              </Pressable>
              {shotYds != null && (
                <View
                  style={{
                    paddingHorizontal: space(2),
                    paddingVertical: space(1),
                    borderRadius: radius.pill,
                    backgroundColor: colors.skyTint,
                  }}
                >
                  <Text style={[type.label, { color: colors.skyText }]}>
                    {dogleg
                      ? `${formatYards(dogleg.toBend, unit)} to the bend`
                      : `${formatYards(toPin ?? 0, unit)} to pin`}
                  </Text>
                </View>
              )}
            </View>
            {/* Dogleg: the straight shot, what's left after the corner, and the whole way */}
            {dogleg && (
              <View style={{ flexDirection: "row", gap: space(1) }}>
                {(
                  [
                    ["Straight", dogleg.toBend],
                    ["Bend to pin", dogleg.after],
                    ["Total", dogleg.total],
                  ] as const
                ).map(([labelText, yds]) => (
                  <View
                    key={labelText}
                    style={{
                      flex: 1,
                      paddingVertical: space(1),
                      paddingHorizontal: space(1.5),
                      borderRadius: radius.md,
                      backgroundColor: colors.surface,
                    }}
                  >
                    <Text style={[type.caption, { color: colors.muted }]}>{labelText}</Text>
                    <Text style={[type.label, { color: colors.text }]}>
                      {formatYards(yds, unit)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={[type.body, { color: showWhy ? colors.text : colors.muted }]}>
              {showWhy && suggestion && shotYds != null
                ? explainSuggestion(suggestion, shotYds, unit) +
                  (dogleg ? " The hole bends, so this is for the straight shot to the corner." : "")
                : !onHole && holeShots.length === 0
                  ? "You're not on this hole yet. Distances are from the tee."
                  : [
                      holeShots.length === 0
                        ? "Tap Mark Shot where your ball is"
                        : `${holeShots.length} ${holeShots.length === 1 ? "shot" : "shots"} marked`,
                      lastShotYds != null && `last shot ${formatYards(lastShotYds, unit)}`,
                      onGreen && "you're on the green",
                    ]
                      .filter(Boolean)
                      .join("  •  ")}
            </Text>
          </>
        )}

        {/* Undo and the way on to the next hole; Mark Shot is the big button underneath. Once
            the hole is finished, the big button moves on instead. */}
        <View style={{ flexDirection: "row", gap: space(1.5) }}>
          <Button
            label={isX ? "Undo X" : "Undo"}
            icon="arrow-undo-outline"
            variant="secondary"
            disabled={holeShots.length === 0 && !isX}
            onPress={() => undoShot(holeNumber)}
            style={{ flex: 1 }}
          />
          {!done && (
            <Button
              label={next ? `Hole ${next.number}` : "Finish"}
              icon={next ? "chevron-forward" : "flag-outline"}
              variant="secondary"
              onPress={goNext}
              style={{ flex: 1 }}
            />
          )}
        </View>
        {done ? (
          next ? (
            <Button label={`Next: Hole ${next.number}`} onPress={goNext} />
          ) : (
            <Button label="Finish round" icon="flag" loading={saving} onPress={confirmEnd} />
          )
        ) : (
          <View style={{ flexDirection: "row", gap: space(1.5) }}>
            <Button
              label="Mark Shot"
              icon="location-outline"
              disabled={live.denied}
              onPress={mark}
              style={{ flex: 1 }}
            />
            {onGreen && (
              <Button
                label="In the hole"
                icon="flag"
                variant="accent"
                onPress={holeOut}
                style={{ flex: 1 }}
              />
            )}
          </View>
        )}
      </View>

      <ConfirmDialog dialog={dialog} onClose={() => setDialog(null)} />
    </View>
  );
}

function HoleArrow({
  label,
  side,
  onPress,
}: {
  label: string;
  side: "left" | "right";
  onPress: () => void;
}) {
  const { colors, type, radius, space } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Hole ${label}`}
      style={({ pressed }) => ({
        position: "absolute",
        bottom: space(5),
        [side]: space(2),
        flexDirection: side === "left" ? "row" : "row-reverse",
        alignItems: "center",
        gap: space(0.5),
        height: 44,
        paddingHorizontal: space(2),
        borderRadius: radius.pill,
        backgroundColor: colors.heroBg,
        opacity: pressed ? 0.8 : 0.95,
      })}
    >
      <Ionicons
        name={side === "left" ? "chevron-back" : "chevron-forward"}
        size={18}
        color={colors.onHero}
      />
      <Text style={[type.label, { color: colors.onHero }]}>{label}</Text>
    </Pressable>
  );
}
