// Sign-in page (mockup-02-sign-in.png)
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { useSession } from "@/services/session";
import { useTheme } from "@/theme";

function notYet(feature: string) {
  Alert.alert(feature, "This isn't available yet.");
}

export default function SignIn() {
  const { colors, type, screenPadding, space } = useTheme();
  const { signIn, signInAsGuest } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // On success the root layout's protected routes switch to the tabs automatically.
  async function handleSignIn() {
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't sign in. Try again.");
      setSubmitting(false);
    }
  }

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/splash"));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: screenPadding, gap: space(2) }}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{ width: 48, height: 48, justifyContent: "center", marginLeft: -4 }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>

          <View style={{ gap: space(1), marginBottom: space(1) }}>
            <Text style={[type.display, { color: colors.text }]}>Welcome back</Text>
            <Text style={[type.subtitle, { color: colors.muted }]}>
              Sign in to track your rounds and get caddie advice.
            </Text>
          </View>

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleSignIn}
          />

          <Pressable
            onPress={() => notYet("Reset password")}
            accessibilityRole="link"
            hitSlop={{ top: 8, bottom: 8 }}
            style={{ alignSelf: "flex-end", minHeight: 32, justifyContent: "center" }}
          >
            <Text style={[type.body, { color: colors.skyText }]}>Forgot password?</Text>
          </Pressable>

          {error && (
            <Text accessibilityRole="alert" style={[type.body, { color: colors.danger }]}>
              {error}
            </Text>
          )}

          <Button label="Sign In" onPress={handleSignIn} loading={submitting} />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space(2),
              marginVertical: space(0.5),
            }}
          >
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
            <Text style={[type.body, { color: colors.muted }]}>or</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          </View>

          <Button
            label="Continue with Outlook"
            variant="secondary"
            onPress={() => notYet("Outlook sign-in")}
          />
          <Button
            label="Continue with Google"
            variant="secondary"
            onPress={() => notYet("Google sign-in")}
          />
          <Button label="Continue as guest" variant="secondary" onPress={signInAsGuest} />

          <Pressable
            onPress={() => router.replace("/create-account")}
            accessibilityRole="link"
            style={{
              marginTop: "auto",
              minHeight: 48,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={[type.body, { color: colors.muted }]}>New here? Create an account</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
