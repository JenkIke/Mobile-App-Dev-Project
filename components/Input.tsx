// Input.tsx — labelled text field (Figma: Input)
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { useTheme } from "../theme";

type InputProps = TextInputProps & { label: string };

export default function Input({ label, style, ...props }: InputProps) {
  const { colors, type, radius, space } = useTheme();
  return (
    <View style={{ gap: space(1) }}>
      <Text style={[type.caption, { color: colors.muted, fontSize: 14 }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[
          type.body,
          {
            height: 52,
            paddingHorizontal: space(2),
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            color: colors.text,
          },
          style,
        ]}
        {...props}
      />
    </View>
  );
}
