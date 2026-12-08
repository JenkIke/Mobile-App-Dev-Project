// CourseOverviewMap.tsx — satellite map of a whole course on Round Setup: every hole's line from tee
// to green, the greens, and the hole numbers at the tees. Tapping a number calls onSelectHole.
// (Web uses CourseOverviewMap.web.tsx.)
import { useRef } from "react";
import { Platform, Text, View } from "react-native";
import MapView, { Marker, Polygon, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import type { CourseLayout } from "@/services/courseHoles";
import { useTheme } from "../theme";

export type CourseOverviewMapProps = {
  layout: CourseLayout;
  onSelectHole?: (holeNumber: number) => void;
};

export default function CourseOverviewMap({ layout, onSelectHole }: CourseOverviewMapProps) {
  const { colors, type, radius } = useTheme();
  const map = useRef<MapView>(null);

  function fit() {
    const points = layout.holes.flatMap((h) => h.path);
    map.current?.fitToCoordinates(points, {
      edgePadding: { top: 30, right: 30, bottom: 30, left: 30 },
      animated: false,
    });
  }

  return (
    <View style={{ flex: 1, borderRadius: radius.lg, overflow: "hidden" }}>
      <MapView
        // A new layout (e.g. McCall Lake's par 3) gets a fresh map, fitted to its holes
        key={`${layout.placeId}-${layout.name}`}
        ref={map}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        mapType="satellite"
        onMapReady={fit}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        pitchEnabled={false}
      >
        {layout.holes.map((h) => (
          <Polyline
            key={`line-${h.number}`}
            coordinates={h.path}
            strokeColor="rgba(255,255,255,0.85)"
            strokeWidth={2}
          />
        ))}
        {layout.holes.map((h) =>
          h.green ? (
            <Polygon
              key={`green-${h.number}`}
              coordinates={h.green}
              fillColor="rgba(67,160,71,0.45)"
              strokeColor="rgba(255,255,255,0.9)"
              strokeWidth={1}
            />
          ) : null,
        )}
        {layout.holes.map((h) => (
          <Marker
            key={`tee-${h.number}`}
            coordinate={h.tee}
            anchor={{ x: 0.5, y: 0.5 }}
            // Android draws custom markers as a picture; keep it updating so the number shows
            tracksViewChanges
            onPress={onSelectHole ? () => onSelectHole(h.number) : undefined}
          >
            <View
              style={{
                minWidth: 22,
                height: 22,
                paddingHorizontal: 4,
                borderRadius: 11,
                borderWidth: 1.5,
                borderColor: "#FFFFFF",
                backgroundColor: colors.heroBg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[type.caption, { fontSize: 11, fontWeight: "700", color: "#FFFFFF" }]}>
                {h.number}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}
