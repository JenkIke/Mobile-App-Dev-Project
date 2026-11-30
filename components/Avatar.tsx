// Avatar.tsx — round initial badge (Figma: Avatar)
import { Pressable, Text } from "react-native";
import { useTheme } from "../theme";

type AvatarProps = { name: string; size?: number; onPress?: () => void };

export default function Avatar({ name, size = 48, onPress }: AvatarProps) {
  const { colors, type, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={onPress ? "Open profile" : name}
      hitSlop={8}
      style={{
        width: size,
        height: size,
        borderRadius: radius.pill,
        backgroundColor: colors.sky,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={[type.heading, { color: colors.onHero }]}>{name.charAt(0).toUpperCase()}</Text>
    </Pressable>
  );
}
