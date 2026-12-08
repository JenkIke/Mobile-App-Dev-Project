// ShotMap.tsx — one saved hole on a satellite map: where every shot was played from, with putts in
// flag yellow, the green and the pin. Used on Round Details. (Web uses ShotMap.web.tsx.)
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRef } from "react";
import { Platform, Text, View } from "react-native";
import MapView, { Marker, Polygon, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import type { HoleTrack } from "@/types/round";
import { useTheme } from "../theme";

export type ShotMapProps = {
  track: HoleTrack;
  height?: number;
};

export default function ShotMap({ track, height = 280 }: ShotMapProps) {
  const { colors, course, type, radius } = useTheme();
  const map = useRef<MapView>(null);
  const { shots } = track;
  const last = shots[shots.length - 1];

  function fit() {
    map.current?.fitToCoordinates([track.tee, track.pin, ...shots], {
      edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
      animated: false,
    });
  }

  return (
    <View style={{ height, borderRadius: radius.lg, overflow: "hidden" }}>
      <MapView
        ref={map}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        mapType="satellite"
        onMapReady={fit}
        showsCompass={false}
        toolbarEnabled={false}
        pitchEnabled={false}
      >
        {track.green && (
          <Polygon
            coordinates={track.green}
            fillColor="rgba(67,160,71,0.35)"
            strokeColor="rgba(255,255,255,0.9)"
            strokeWidth={2}
          />
        )}
        <Polyline
          coordinates={[track.tee, track.pin]}
          strokeColor="rgba(255,255,255,0.5)"
          strokeWidth={2}
          lineDashPattern={[6, 6]}
        />
        {/* Shot to shot, then the last one into the hole */}
        {shots.slice(1).map((s, i) => (
          <Polyline
            key={`line-${i}`}
            coordinates={[shots[i], s]}
            strokeColor={s.putt ? colors.accent : "#FFFFFF"}
            strokeWidth={3}
          />
        ))}
        {last?.holed && (
          <Polyline coordinates={[last, track.pin]} strokeColor={colors.accent} strokeWidth={3} />
        )}
        <Marker coordinate={track.pin} anchor={{ x: 0.2, y: 1 }} tracksViewChanges={false}>
          <Ionicons name="flag" size={28} color={course.flag} />
        </Marker>
        {shots.map((s, i) => (
          <Marker
            key={`shot-${i}`}
            coordinate={s}
            anchor={{ x: 0.5, y: 0.5 }}
            // Android draws custom markers as a picture; keep it updating so the number shows
            tracksViewChanges
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                borderWidth: 2,
                borderColor: "#FFFFFF",
                backgroundColor: s.putt ? colors.accent : colors.sky,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={[
                  type.caption,
                  {
                    fontSize: 11,
                    fontWeight: "700",
                    color: s.putt ? colors.onAccent : "#FFFFFF",
                  },
                ]}
              >
                {i + 1}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}
