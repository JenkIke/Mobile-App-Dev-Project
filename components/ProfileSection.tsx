// ProfileSection.tsx — titled card that groups settings on the Profile screen
import { type ReactNode } from "react";
import { Text, View } from "react-native";
import { useTheme } from "../theme";

export default function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { colors, type, radius, space, shadow } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: space(2),
          gap: space(2),
        },
        shadow,
      ]}
    >
      <Text accessibilityRole="header" style={[type.heading, { color: colors.text }]}>
        {title}
      </Text>

      {children}
    </View>
  );
}
