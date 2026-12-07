// BackHeader.tsx — back arrow with a centred screen title (Figma: BackButton + NavTitle)
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, type Href } from "expo-router";
import { type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme";

type Props = {
  title: string;
  /** Where Back goes when there is no screen to go back to (e.g. opened from a link) */
  fallback?: Href;
  /** Replaces the default back behaviour, e.g. to confirm discarding changes */
  onBack?: () => void;
  /** Optional button on the right, at most 48 wide */
  right?: ReactNode;
};

export default function BackHeader({ title, fallback = "/", onBack, right }: Props) {
  const { colors, type } = useTheme();
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace(fallback)));

  return (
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
        numberOfLines={1}
        style={[type.heading, { flex: 1, textAlign: "center", color: colors.text, fontSize: 22 }]}
      >
        {title}
      </Text>
      <View style={{ width: 48, alignItems: "flex-end" }}>{right}</View>
    </View>
  );
}
