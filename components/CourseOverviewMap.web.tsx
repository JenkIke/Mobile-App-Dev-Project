// CourseOverviewMap.web.tsx — react-native-maps has no web version, so the browser shows a
// placeholder.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTheme } from "../theme";
import type { CourseOverviewMapProps } from "./CourseOverviewMap";

export default function CourseOverviewMap({ layout }: CourseOverviewMapProps) {
  const { colors, type, radius, space } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        minHeight: 160,
        borderRadius: radius.lg,
        backgroundColor: colors.heroBg,
        alignItems: "center",
        justifyContent: "center",
        gap: space(1),
      }}
    >
      <Ionicons name="map-outline" size={28} color={colors.onHeroMuted} />
      <Text style={[type.caption, { color: colors.onHeroMuted }]}>
        The map of all {layout.holes.length} holes shows on your phone
      </Text>
    </View>
  );
}
