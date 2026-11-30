// ComingSoon.tsx — temporary body for tabs that are not built yet
import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../theme";

export default function ComingSoon({ title }: { title: string }) {
  const { colors, type, screenPadding, space } = useTheme();
  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg, padding: screenPadding, gap: space(1) }}
    >
      <Text style={[type.title, { color: colors.text }]}>{title}</Text>
      <Text style={[type.body, { color: colors.muted }]}>Coming soon.</Text>
    </SafeAreaView>
  );
}
