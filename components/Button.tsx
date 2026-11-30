import {
  ActivityIndicator,
  Pressable,
  Text,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../theme";

type ButtonVariant = "primary" | "secondary" | "accent";

type ButtonProps = {
  label: string;
  variant?: ButtonVariant;
  onPress?: (event: GestureResponderEvent) => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  /** Shows a spinner instead of the label and blocks taps */
  loading?: boolean;
};

export default function Button({
  label,
  variant = "primary",
  onPress,
  style,
  disabled = false,
  loading = false,
}: ButtonProps) {
  const { colors, type, radius } = useTheme();
  const styles = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: "transparent" },
    secondary: { bg: colors.surface, fg: colors.primary, border: colors.border },
    accent: { bg: colors.accent, fg: colors.onAccent, border: "transparent" },
  }[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        {
          height: 52,
          borderRadius: radius.md,
          borderWidth: 1.5,
          backgroundColor: styles.bg,
          borderColor: styles.border,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={styles.fg} />
      ) : (
        <Text style={[type.label, { color: styles.fg }]}>{label}</Text>
      )}
    </Pressable>
  );
}
