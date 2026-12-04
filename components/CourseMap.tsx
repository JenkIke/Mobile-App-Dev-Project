// CourseMap.tsx — map of courses with the golfer's position. Tapping a pin selects the course,
// which moves it to the top of the list. (Web uses CourseMap.web.tsx.)
import { useEffect, useRef } from "react";
import { View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, type MapStyleElement } from "react-native-maps";
import { ACCESS_LABEL, type NearbyCourse } from "@/services/courses";
import type { LatLng } from "@/utils/distance";
import { useTheme } from "../theme";

export type CourseMapProps = {
  position: LatLng | null;
  courses: NearbyCourse[];
  selectedId: string | null;
  onSelect: (course: NearbyCourse) => void;
  height?: number;
};

// Google's map in the app's dark greens, so dark mode doesn't flash a white map
const DARK_MAP: MapStyleElement[] = [
  { elementType: "geometry", stylers: [{ color: "#17221B" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9DADA3" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0E1612" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2C3D32" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1A2E1F" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#12303F" }] },
];

export default function CourseMap({
  position,
  courses,
  selectedId,
  onSelect,
  height = 220,
}: CourseMapProps) {
  const { colors, radius, isDark } = useTheme();
  const map = useRef<MapView>(null);

  // Zoom to fit the golfer and every course whenever the list changes
  useEffect(() => {
    const points = courses.map((c) => ({ latitude: c.latitude, longitude: c.longitude }));
    if (position) points.push(position);
    if (points.length === 0) return;
    map.current?.fitToCoordinates(points, {
      edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
      animated: true,
    });
  }, [courses, position]);

  // Pin colours follow the access badges: green public, blue semi-private, grey otherwise
  const pinColor = (c: NearbyCourse) =>
    c.access === "public"
      ? colors.primary
      : c.access === "semi_private"
        ? colors.sky
        : colors.muted;

  const start = position ?? courses[0];

  return (
    <View style={{ height, borderRadius: radius.lg, overflow: "hidden" }}>
      <MapView
        ref={map}
        provider={PROVIDER_GOOGLE}
        style={{ flex: 1 }}
        customMapStyle={isDark ? DARK_MAP : []}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        initialRegion={
          start
            ? {
                latitude: start.latitude,
                longitude: start.longitude,
                latitudeDelta: 0.3,
                longitudeDelta: 0.3,
              }
            : undefined
        }
      >
        {courses.map((c) => (
          <Marker
            // Changing the key redraws the pin, so its colour updates when selected
            key={`${c.id}-${c.id === selectedId}`}
            coordinate={{ latitude: c.latitude, longitude: c.longitude }}
            title={c.name}
            description={ACCESS_LABEL[c.access]}
            pinColor={c.id === selectedId ? colors.accent : pinColor(c)}
            onPress={() => onSelect(c)}
          />
        ))}
      </MapView>
    </View>
  );
}
