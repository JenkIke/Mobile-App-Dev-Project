// ThemeToggle.tsx — System / Light / Dark switch (e.g. for a Settings screen)
import { Pressable, Text, View } from "react-native";
import { useTheme, type ThemeMode } from "../theme";

const MODE: { mode: ThemeMode; label: string }[] = [
  { mode: "system", label: "System" },
  { mode: "light", label: "Light" },
  { mode: "dark", label: "Dark" },
];

export default function ThemeToggle() {
  const { mode, setMode, colors, type, radius, space } = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: space(1) }}>
      {MODE.map((o) => {
        const active = o.mode === mode;
        return (
          <Pressable
            key={o.mode}
            onPress={() => setMode(o.mode)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              paddingHorizontal: space(2),
              paddingVertical: space(1),
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.border,
              backgroundColor: active ? colors.primary : colors.surface,
            }}
          >
            <Text
              style={[
                type.caption,
                { fontSize: 14, color: active ? colors.onPrimary : colors.text },
              ]}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
