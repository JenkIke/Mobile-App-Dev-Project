import { Tabs } from "expo-router/js-tabs";
import NavBar from "@/components/NavBar";

// Tab icons and labels live in components/NavBar.tsx
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <NavBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="play" />
      <Tabs.Screen name="bag" />
      <Tabs.Screen name="stats" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
