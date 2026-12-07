import { Stack } from "expo-router";

// Stats tab stack: Stats -> Round History -> Round Details, and Add / Edit Round.
// Inside (tabs), so the tab bar stays visible (UX Flow: "pushed in a tab").
export const unstable_settings = { initialRouteName: "index" };

export default function StatsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
