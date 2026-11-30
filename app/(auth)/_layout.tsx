import { Stack } from "expo-router";

// Landing page opens first; sign-in is pushed on top of it.
export const unstable_settings = { initialRouteName: "splash" };

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="splash" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="create-account" />
    </Stack>
  );
}
