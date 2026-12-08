// HoleMap.web.tsx — react-native-maps has no web version, so the browser shows a placeholder.
// Distances and shot marking on the hole screen still work.
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTheme } from "../theme";
import type { HoleMapProps } from "./HoleMap";

export default function HoleMap({ hole }: HoleMapProps) {
  const { colors, type, space } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.heroBg,
        alignItems: "center",
        justifyContent: "center",
        gap: space(1),
      }}
    >
      <Ionicons name="flag" size={32} color={colors.onHeroMuted} />
      <Text style={[type.caption, { color: colors.onHeroMuted }]}>
        Hole {hole.number} map shows on your phone
      </Text>
    </View>
  );
}
