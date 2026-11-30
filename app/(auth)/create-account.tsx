// Create-account page. No mockup yet: follows the sign-in page's layout (mockup-02-sign-in.png).
import Button from "@/components/Button";
import Input from "@/components/Input";
import { useSession } from "@/services/session";
import { useTheme } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MIN_PASSWORD = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CreateAccount() {
  const { colors, type, radius, screenPadding, space } = useTheme();
  const { signUp, resendConfirmation } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function validate(): string | null {
    if (!name.trim()) return "Enter your name.";
    if (!EMAIL_PATTERN.test(email.trim())) return "Enter a valid email address.";
    if (password.length < MIN_PASSWORD)
      return `Password must be at least ${MIN_PASSWORD} characters.`;
    if (password !== confirm) return "Passwords don't match.";
    return null;
  }

  // If Supabase signs the user straight in, the root layout switches to the tabs automatically.
  async function handleSubmit() {
    const problem = validate();
    setError(problem);
    if (problem) return;

    setSubmitting(true);
    try {
      const { needsEmailConfirmation } = await signUp(name.trim(), email.trim(), password);
      if (needsEmailConfirmation) {
        setSentTo(email.trim());
        setSubmitting(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create your account. Try again.");
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (!sentTo) return;
    setError(null);
    setNotice(null);
    try {
      await resendConfirmation(sentTo);
      setNotice("Email sent again. Check your inbox and spam folder.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't resend the email. Try again later.");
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

          {sentTo ? (
            // Email confirmation is switched on in Supabase
            <View style={{ gap: space(2) }}>
              <View
                style={{
                  alignSelf: "flex-start",
                  padding: space(2),
                  borderRadius: radius.pill,
                  backgroundColor: colors.tint,
                }}
              >
                <Ionicons name="mail-outline" size={32} color={colors.primary} />
              </View>
              <Text style={[type.display, { color: colors.text }]}>Check your email</Text>
              <Text style={[type.body, { color: colors.muted, fontSize: 17 }]}>
                We sent a confirmation link to{" "}
                <Text style={{ color: colors.text, fontWeight: "600" }}>{sentTo}</Text>. Tap
                &quot;Confirm email address&quot; in that email, then come back and sign in.
              </Text>
              <Text style={[type.body, { color: colors.muted }]}>
                The page that opens may not load, which is fine. If it says the link has expired,
                tap Resend email below and use the newest email. Each link works only once.
              </Text>

              {error && (
                <Text accessibilityRole="alert" style={[type.body, { color: colors.danger }]}>
                  {error}
                </Text>
              )}
              {notice && <Text style={[type.body, { color: colors.primary }]}>{notice}</Text>}

              <Button label="Go to Sign In" onPress={() => router.replace("/sign-in")} />

              <Pressable
                onPress={handleResend}
                accessibilityRole="button"
                style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }}
              >
                <Text style={[type.body, { color: colors.muted }]}>
                  Didn&apos;t get it? <Text style={{ color: colors.skyText }}>Resend email</Text>
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={{ gap: space(1), marginBottom: space(1) }}>
                <Text style={[type.display, { color: colors.text }]}>Create account</Text>
                <Text style={[type.body, { color: colors.muted, fontSize: 17 }]}>
                  Save your rounds, track your stats and get caddie advice.
                </Text>
              </View>

              <Input
                label="Name"
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
              />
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
                placeholder={`At least ${MIN_PASSWORD} characters`}
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
              />
              <Input
                label="Confirm password"
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Type it again"
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
              />

              {error && (
                <Text accessibilityRole="alert" style={[type.body, { color: colors.danger }]}>
                  {error}
                </Text>
              )}

              <Button
                label="Create Account"
                onPress={handleSubmit}
                loading={submitting}
                style={{ marginTop: space(1) }}
              />

              <Pressable
                onPress={() => router.replace("/sign-in")}
                accessibilityRole="link"
                style={{
                  marginTop: "auto",
                  minHeight: 48,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={[type.body, { color: colors.muted }]}>
                  Already have an account? <Text style={{ color: colors.skyText }}>Sign in</Text>
                </Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
