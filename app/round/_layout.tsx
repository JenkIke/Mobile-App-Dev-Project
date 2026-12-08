import { Stack } from "expo-router";
import { RoundProvider } from "@/services/round";

// In-round screens (ARCHITECTURE.md: round/ setup, hole/[number], caddie, scorecard, summary).
// Outside the (tabs) group, so the tab bar is hidden for the whole round.
export default function RoundLayout() {
  return (
    <RoundProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </RoundProvider>
  );
}
