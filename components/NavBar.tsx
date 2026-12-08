// NavBar.tsx — bottom tab bar (Figma: TabBar). Used as the `tabBar` of app/(tabs)/_layout.tsx.
import Ionicons from "@expo/vector-icons/Ionicons";
import { type BottomTabBarProps } from "expo-router/js-tabs";
import { type ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

/** One entry per file in app/(tabs). Filled icon when active, outline when not (ARCHITECTURE.md §11). */
const TABS: Record<string, { label: string; icon: IconName; iconOutline: IconName }> = {
  index: { label: "Home", icon: "home", iconOutline: "home-outline" },
  play: { label: "Play", icon: "golf", iconOutline: "golf-outline" },
  bag: { label: "Bag", icon: "bag-handle", iconOutline: "bag-handle-outline" },
  stats: { label: "Stats", icon: "stats-chart", iconOutline: "stats-chart-outline" },
  profile: { label: "Profile", icon: "person", iconOutline: "person-outline" },
};

export default function NavBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors, type, space } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        paddingTop: space(1),
        paddingBottom: Math.max(insets.bottom, space(1)),
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null; // route without a tab entry (e.g. a hidden screen)

        const focused = index === state.index;
        const color = focused ? colors.primary : colors.muted;

        const onPress = () => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            style={{
              flex: 1,
              minHeight: 48,
              alignItems: "center",
              justifyContent: "center",
              gap: space(0.25),
            }}
          >
            <Ionicons name={focused ? tab.icon : tab.iconOutline} size={24} color={color} />
            <Text style={[type.caption, { color, fontWeight: "600" }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
