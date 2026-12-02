import { Stack } from "expo-router";

// In-round screens (ARCHITECTURE.md: round/ setup, hole/[number], caddie, scorecard, summary).
// Outside the (tabs) group, so the tab bar is hidden for the whole round.
export default function RoundLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
