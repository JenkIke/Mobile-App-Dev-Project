// CourseMap.web.tsx — react-native-maps has no web version, so the browser preview shows a
// placeholder. The course list below it still works.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTheme } from "../theme";
import type { CourseMapProps } from "./CourseMap";

export default function CourseMap({ height = 220 }: CourseMapProps) {
  const { colors, type, radius, space } = useTheme();
  return (
    <View
      style={{
        height,
        borderRadius: radius.lg,
        backgroundColor: colors.tint,
        alignItems: "center",
        justifyContent: "center",
        gap: space(1),
      }}
    >
      <Ionicons name="map-outline" size={32} color={colors.primary} />
      <Text style={[type.caption, { color: colors.muted }]}>The map shows on Android</Text>
    </View>
  );
}
