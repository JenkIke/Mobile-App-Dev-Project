// Landing page (mockup-01-splash.png)
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/Button";
import Logo from "@/components/Logo";
import { useTheme } from "@/theme";

export default function Splash() {
  const { colors, type, screenPadding, space } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.heroBg, padding: screenPadding }}>
      {/* Always light icons: this screen is dark green in both themes */}
      <StatusBar style="light" />

      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space(2) }}>
        <Logo size={140} />
        <Text
          style={[
            type.display,
            { color: colors.onHero, fontSize: 40, lineHeight: 48, marginTop: space(3) },
          ]}
        >
          TeeMetric
        </Text>
        <Text style={[type.body, { color: colors.onHeroLink, fontSize: 18 }]}>
          Your smart pocket caddie
        </Text>
      </View>

      <View style={{ gap: space(1) }}>
        <Button
          label="Get Started"
          variant="accent"
          onPress={() => router.push("/create-account")}
        />
        <Pressable
          onPress={() => router.push("/sign-in")}
          accessibilityRole="link"
          style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={[type.body, { color: colors.onHeroLink }]}>I already have an account</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
