// CourseMap.tsx — map of courses with the golfer's position. Tapping a pin selects the course,
// which moves it to the top of the list. (Web uses CourseMap.web.tsx.)
import { useEffect, useRef } from "react";
import { Platform, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, type MapStyleElement } from "react-native-maps";
import { ACCESS_LABEL, type NearbyCourse } from "@/services/courses";
import type { LatLng } from "@/utils/distance";
import { darkColors, useTheme } from "../theme";
import { pinColorName } from "./CourseLegend";

export type CourseMapProps = {
  position: LatLng | null;
  courses: NearbyCourse[];
  selectedId: string | null;
  onSelect: (course: NearbyCourse) => void;
  height?: number;
};

// Google's map in the app's dark greens, so dark mode doesn't flash a white map
const DARK_MAP: MapStyleElement[] = [
  { elementType: "geometry", stylers: [{ color: darkColors.surface }] },
  { elementType: "labels.text.fill", stylers: [{ color: darkColors.muted }] },
  { elementType: "labels.text.stroke", stylers: [{ color: darkColors.bg }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: darkColors.border }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: darkColors.tint }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: darkColors.skyTint }] },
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

  const start = position ?? courses[0];

  return (
    <View style={{ height, borderRadius: radius.lg, overflow: "hidden" }}>
      <MapView
        ref={map}
        // Google Maps on Android; Apple Maps on iPhone (Expo Go on iOS can't show Google Maps)
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        style={{ flex: 1 }}
        customMapStyle={isDark ? DARK_MAP : []}
        userInterfaceStyle={isDark ? "dark" : "light"}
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
        {courses.map((c) => {
          const selected = c.id === selectedId;
          const size = selected ? 24 : 16;
          return (
            <Marker
              // Changing the key redraws the pin, so it grows when selected
              key={`${c.id}-${selected}`}
              coordinate={{ latitude: c.latitude, longitude: c.longitude }}
              title={c.name}
              description={ACCESS_LABEL[c.access]}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
              zIndex={selected ? 2 : 1}
              onPress={() => onSelect(c)}
            >
              {/* A dot in the legend colour (Android pins can't be grey, so draw our own) */}
              <View
                style={{
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  borderWidth: selected ? 3 : 2,
                  borderColor: colors.onMap,
                  backgroundColor: colors[pinColorName(c)],
                }}
              />
            </Marker>
          );
        })}
      </MapView>
    </View>
  );
}
