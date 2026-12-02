// Round Setup (mockup-05-round-setup.png). Placeholder: shows the chosen course. Tees, players,
// and live hole tracking (where the golfer is on the hole, using geofencing) come next.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/Button";
import { useTheme } from "@/theme";

type Params = {
  courseId: string;
  name: string;
  address?: string;
  /** Kept for hole tracking later */
  latitude?: string;
  longitude?: string;
};

export default function RoundSetup() {
  const { colors, course, type, radius, shadow, screenPadding, space } = useTheme();
  const { name, address } = useLocalSearchParams<Params>();

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/play"));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: screenPadding, gap: space(3) }}>
        {/* Header: back arrow and centred title, as in the mockup */}
        <View style={{ flexDirection: "row", alignItems: "center", height: 48 }}>
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{ width: 48, height: 48, justifyContent: "center", marginLeft: -4 }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text
            accessibilityRole="header"
            style={[
              type.heading,
              { flex: 1, textAlign: "center", color: colors.text, fontSize: 22 },
            ]}
          >
            Round Setup
          </Text>
          <View style={{ width: 48 }} />
        </View>

        {/* Course */}
        <View
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              gap: space(2),
              padding: space(1.5),
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
            },
            shadow,
          ]}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radius.sm,
              backgroundColor: course.fairway,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="golf" size={28} color={course.pin} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[type.heading, { color: colors.text }]} numberOfLines={2}>
              {name ?? "Golf course"}
            </Text>
            {!!address && (
              <Text style={[type.caption, { color: colors.muted }]} numberOfLines={2}>
                {address}
              </Text>
            )}
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            gap: space(1.5),
            padding: space(2),
            borderRadius: radius.lg,
            backgroundColor: colors.skyTint,
          }}
        >
          <Ionicons name="construct-outline" size={20} color={colors.skyText} />
          <Text style={[type.body, { flex: 1, color: colors.skyText }]}>
            Round tracking is coming soon. You&apos;ll pick tees and players here, then the app will
            follow you hole by hole.
          </Text>
        </View>

        <Button label="Tee Off" icon="flag" disabled style={{ marginTop: "auto" }} />
      </View>
    </SafeAreaView>
  );
}
