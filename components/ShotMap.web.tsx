// ShotMap.web.tsx — react-native-maps has no web version, so the browser shows a placeholder.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTheme } from "../theme";
import type { ShotMapProps } from "./ShotMap";

export default function ShotMap({ height = 280 }: ShotMapProps) {
  const { colors, type, radius, space } = useTheme();
  return (
    <View
      style={{
        height,
        borderRadius: radius.lg,
        backgroundColor: colors.heroBg,
        alignItems: "center",
        justifyContent: "center",
        gap: space(1),
      }}
    >
      <Ionicons name="map-outline" size={28} color={colors.onHeroMuted} />
      <Text style={[type.caption, { color: colors.onHeroMuted }]}>
        The shot map shows on your phone
      </Text>
    </View>
  );
}
