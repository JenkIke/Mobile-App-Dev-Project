// HoleMap.tsx — satellite map of one hole, turned so the tee is at the bottom and the green at
// the top. Shows the green, the line of the hole, the tee, the flag, every marked shot with the
// distance between shots, and the way still to go: a dashed line to the pin, bending round the
// corner on a dogleg, with the distance on each leg (in the golfer's unit from Profile).
// (Web uses HoleMap.web.tsx.)
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import MapView, { Marker, Polygon, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import type { Hole } from "@/services/courseHoles";
import { useUnits } from "@/services/profile";
import type { Shot } from "@/services/round";
import {
  bearing,
  distanceMeters,
  formatYards,
  fromYards,
  midpoint,
  pathYards,
  yardsBetween,
  type LatLng,
} from "@/utils/distance";
import { useTheme, withAlpha } from "../theme";

export type HoleMapProps = {
  hole: Hole;
  shots: Shot[];
  /** The golfer's live position */
  position: LatLng | null;
  /** The way still to go: [from, pin], or [from, corner, ..., pin] on a dogleg */
  route?: LatLng[] | null;
  /** Long-press on the map (the test course uses it to move the pin) */
  onLongPress?: (point: LatLng) => void;
  /** Shows where the front and back distances (in yards) are measured to */
  greenEdges?: { front: LatLng; back: LatLng; frontYds: number; backYds: number } | null;
  /**
   * Testing: two buttons, "you" and the flag. Tapping the map moves whichever is highlighted.
   * While "you" are simulated, a walking marker replaces the phone's GPS dot.
   */
  simulate?: {
    /** What a tap on the map moves; null = taps do nothing */
    mode: SimulateMode;
    setMode: (mode: SimulateMode) => void;
    onTap: (point: LatLng) => void;
    /** The position is pretend, not GPS */
    simulated: boolean;
  };
};

export type SimulateMode = "me" | "flag" | null;

/** Only draw the golfer-to-pin line when they are actually near the hole */
const NEAR_HOLE_M = 800;

/** Zoom when following the golfer */
const FOLLOW_ZOOM = 19;
const FOLLOW_ALTITUDE = 150;

/** Google zoom (and Apple altitude) that fits `spanM` metres into about 500 points of map */
function zoomFor(spanM: number, latitude: number) {
  const latScale = Math.cos((latitude * Math.PI) / 180);
  const zoom = Math.log2((156_543 * latScale * 500) / Math.max(spanM, 120));
  return { zoom: Math.min(Math.max(zoom, 14), 19), altitude: Math.max(spanM * 2, 300) };
}

/** Camera that fits the whole hole, looking from the tee towards the green */
function holeCamera(hole: Hole) {
  const lengthM = (pathYards(hole.path) / 1.09361) * 1.35; // a little room around the hole
  return {
    center: midpoint(hole.tee, hole.pin),
    heading: bearing(hole.tee, hole.pin),
    pitch: 0,
    ...zoomFor(lengthM, hole.tee.latitude),
  };
}

/** The hole plus the golfer and their shots, still looking down the hole */
function overviewCamera(hole: Hole, extra: LatLng[]) {
  const points = [hole.tee, hole.pin, ...extra];
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const center = {
    latitude: (Math.min(...lats) + Math.max(...lats)) / 2,
    longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2,
  };
  const spanM = Math.max(...points.map((p) => distanceMeters(center, p))) * 2 * 1.35;
  return {
    center,
    heading: bearing(hole.tee, hole.pin),
    pitch: 0,
    ...zoomFor(spanM, center.latitude),
  };
}

export default function HoleMap({
  hole,
  shots,
  position,
  route,
  onLongPress,
  greenEdges,
  simulate,
}: HoleMapProps) {
  const { colors, course, type, radius, space } = useTheme();
  const unit = useUnits();
  const map = useRef<MapView>(null);

  // Swing round to the new hole whenever the hole changes (not when only its pin moves)
  const { number } = hole;
  const holeRef = useRef(hole);
  useEffect(() => {
    holeRef.current = hole;
  });
  useEffect(() => {
    map.current?.animateCamera(holeCamera(holeRef.current), { duration: 600 });
  }, [number]);

  const last = shots[shots.length - 1];
  const nearHole = !!position && distanceMeters(position, hole.pin) < NEAR_HOLE_M;

  function focusMe() {
    if (!position) return;
    map.current?.animateCamera(
      { center: position, zoom: FOLLOW_ZOOM, altitude: FOLLOW_ALTITUDE },
      { duration: 500 },
    );
  }

  function showAll() {
    const extra: LatLng[] = [...shots];
    if (position && nearHole) extra.push(position);
    map.current?.animateCamera(overviewCamera(hole, extra), { duration: 500 });
  }
  const legs = route ? route.slice(1).map((p, i) => [route[i], p] as const) : [];

  const label = (text: string, tone: "accent" | "white" = "white") => (
    <View
      style={{
        paddingHorizontal: space(0.75),
        paddingVertical: space(0.25),
        borderRadius: radius.pill,
        backgroundColor: tone === "accent" ? colors.accent : colors.overlay,
      }}
    >
      <Text
        style={[
          type.caption,
          { fontWeight: "700", color: tone === "accent" ? colors.onAccent : colors.onMap },
        ]}
      >
        {text}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={map}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        mapType="satellite"
        initialCamera={holeCamera(hole)}
        showsUserLocation={!simulate?.simulated}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        rotateEnabled
        pitchEnabled={false}
        onLongPress={onLongPress ? (e) => onLongPress(e.nativeEvent.coordinate) : undefined}
        onPress={simulate?.mode ? (e) => simulate.onTap(e.nativeEvent.coordinate) : undefined}
      >
        {hole.green && (
          <Polygon
            coordinates={hole.green}
            fillColor={withAlpha(course.green, 0.35)}
            strokeColor={withAlpha(colors.onMap, 0.9)}
            strokeWidth={2}
          />
        )}

        {/* Line of the hole, tee to green */}
        <Polyline
          coordinates={hole.path}
          strokeColor={withAlpha(colors.onMap, 0.55)}
          strokeWidth={2}
          lineDashPattern={[6, 6]}
        />

        <Marker coordinate={hole.tee} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
          <View
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              borderWidth: 2,
              borderColor: colors.onMap,
              backgroundColor: course.tee,
            }}
          />
        </Marker>

        {/* Flag: the bottom of the pole sits on the pin */}
        <Marker
          key={`pin-${hole.pin.latitude}-${hole.pin.longitude}`}
          coordinate={hole.pin}
          anchor={{ x: 0.2, y: 1 }}
          tracksViewChanges={false}
        >
          <Ionicons name="flag" size={30} color={course.flag} />
        </Marker>

        {/* Shot to shot, with how far each went */}
        {shots.slice(1).map((s, i) => (
          <Polyline
            key={`line-${s.time}`}
            coordinates={[shots[i], s]}
            strokeColor={colors.accent}
            strokeWidth={3}
          />
        ))}
        {shots.slice(1).map((s, i) => (
          <Marker
            key={`dist-${s.time}`}
            coordinate={midpoint(shots[i], s)}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges
          >
            {label(formatYards(yardsBetween(shots[i], s), unit))}
          </Marker>
        ))}

        {/* Still to go: straight to the pin, or round the corner on a dogleg */}
        {route && route.length > 1 && (
          <Polyline
            coordinates={route}
            strokeColor={colors.accent}
            strokeWidth={3}
            lineDashPattern={[8, 6]}
          />
        )}
        {legs.map(([a, b], i) => (
          <Marker
            key={`togo-${i}-${last?.time ?? "live"}-${yardsBetween(a, b)}`}
            coordinate={midpoint(a, b)}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges
          >
            {label(formatYards(yardsBetween(a, b), unit), "accent")}
          </Marker>
        ))}
        {route?.slice(1, -1).map((corner) => (
          <Marker
            key={`bend-${corner.latitude}-${corner.longitude}`}
            coordinate={corner}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: colors.onMap,
                backgroundColor: colors.accent,
              }}
            />
          </Marker>
        ))}

        {/* Front and back of the green, when the To green card is tapped */}
        {greenEdges &&
          (
            [
              ["Front", greenEdges.front, greenEdges.frontYds],
              ["Back", greenEdges.back, greenEdges.backYds],
            ] as const
          ).map(([name, point, yds]) => (
            <Marker
              key={`edge-${name}-${point.latitude}-${point.longitude}`}
              coordinate={point}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges
            >
              {label(`${name} ${fromYards(yds, unit)}`, "accent")}
            </Marker>
          ))}

        {/* Numbered shot markers */}
        {shots.map((s, i) => (
          <Marker
            key={`shot-${s.time}`}
            coordinate={s}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                borderWidth: 2,
                borderColor: colors.onMap,
                backgroundColor: colors.sky,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type.badge, { color: colors.onMap }]}>{i + 1}</Text>
            </View>
          </Marker>
        ))}

        {/* The pretend golfer while simulating */}
        {simulate?.simulated && position && (
          <Marker
            coordinate={position}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            zIndex={10}
          >
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                borderWidth: 3,
                borderColor: colors.onMap,
                backgroundColor: colors.accent,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="walk" size={16} color={colors.onAccent} />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Under the GPS badge: jump to the golfer, or show the whole hole with the golfer on it */}
      <View style={{ position: "absolute", top: space(2) + 48, right: space(2), gap: space(1) }}>
        <MapButton
          icon="locate"
          label="Centre on my position"
          onPress={focusMe}
          disabled={!position}
        />
        <MapButton icon="scan-outline" label="Show the whole hole" onPress={showAll} />
        {/* Testing: pick what a tap on the map moves; the highlighted one moves */}
        {simulate && (
          <>
            <MapButton
              icon={simulate.simulated ? "walk" : "walk-outline"}
              label={
                simulate.mode === "me"
                  ? "Stop simulating, use GPS"
                  : "Simulate: tap the map to move yourself"
              }
              onPress={() => simulate.setMode(simulate.mode === "me" ? null : "me")}
              active={simulate.mode === "me"}
            />
            <MapButton
              icon={simulate.mode === "flag" ? "flag" : "flag-outline"}
              label={
                simulate.mode === "flag" ? "Stop moving the flag" : "Tap the map to move the flag"
              }
              onPress={() => simulate.setMode(simulate.mode === "flag" ? null : "flag")}
              active={simulate.mode === "flag"}
            />
          </>
        )}
      </View>
    </View>
  );
}

function MapButton({
  icon,
  label,
  onPress,
  disabled = false,
  active = false,
}: {
  icon: "locate" | "scan-outline" | "walk" | "walk-outline" | "flag" | "flag-outline";
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Highlighted while a mode is on */
  active?: boolean;
}) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.accent : colors.overlay,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={22} color={active ? colors.onAccent : colors.onMap} />
    </Pressable>
  );
}
