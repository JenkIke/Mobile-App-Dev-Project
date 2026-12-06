// Profile — account information, preferences and sign-out.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, View, } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import ThemeToggle from "@/components/ThemeToggle";
import { useSession } from "@/services/session";
import { useTheme } from "@/theme";

/** Reusable container for sections of the Profile screen. */
function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { colors, type, radius, space, shadow } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: space(2),
          gap: space(2),
        },
        shadow,
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[type.heading, { color: colors.text }]}
      >
        {title}
      </Text>

      {children}
    </View>
  );
}

/** A labelled, read-only profile value. */
function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const { colors, type, space } = useTheme();

  return (
    <View style={{ gap: space(0.5) }}>
      <Text style={[type.caption, { color: colors.muted }]}>
        {label}
      </Text>

      <Text style={[type.body, { color: colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

export default function Profile() {
  const {
    colors,
    type,
    radius,
    screenPadding,
    space,
  } = useTheme();

  const { user, signOut } = useSession();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) return null;

  const isGuest = user.isGuest;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  async function handleSignOut() {
    setSigningOut(true);

    try {
      await signOut();

      // The protected routes in app/_layout.tsx
      // automatically return the user to the auth stack.
    } catch (error) {
      Alert.alert(
        "Couldn't sign out",
        error instanceof Error
          ? error.message
          : "Please try again."
      );

      setSigningOut(false);
    }
  }

  function confirmSignOut() {
    Alert.alert(
      isGuest ? "Exit guest mode?" : "Sign out?",
      isGuest
        ? "You will return to the welcome screen."
        : "You will need to sign in again to access your account.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: isGuest ? "Exit" : "Sign Out",
          style: "destructive",
          onPress: handleSignOut,
        },
      ]
    );
  }

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: colors.bg,
      }}
    >
      <ScrollView
        contentContainerStyle={{
          padding: screenPadding,
          gap: space(3),
          paddingBottom: space(4),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Navigation header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            height: 48,
          }}
        >
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{
              width: 48,
              height: 48,
              justifyContent: "center",
            }}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={colors.text}
            />
          </Pressable>

          <Text
            accessibilityRole="header"
            style={[
              type.heading,
              {
                flex: 1,
                textAlign: "center",
                color: colors.text,
                fontSize: 22,
              },
            ]}
          >
            My Profile
          </Text>

          <View style={{ width: 48 }} />
        </View>

        {/* Account header */}
        <View
          style={{
            alignItems: "center",
            gap: space(1),
            paddingVertical: space(1),
          }}
        >
          <Avatar
            name={user.fullName}
            size={88}
          />

          <Text
            style={[
              type.title,
              {
                color: colors.text,
                textAlign: "center",
              },
            ]}
          >
            {user.fullName}
          </Text>

          <Text
            style={[
              type.body,
              {
                color: colors.muted,
                textAlign: "center",
              },
            ]}
          >
            {user.email ?? "Playing without an account"}
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space(0.75),
              backgroundColor: colors.tint,
              borderRadius: radius.pill,
              paddingHorizontal: space(1.5),
              paddingVertical: space(0.75),
            }}
          >
            <Ionicons
              name={
                isGuest
                  ? "person-outline"
                  : "checkmark-circle-outline"
              }
              size={16}
              color={colors.primary}
            />

            <Text
              style={[
                type.caption,
                { color: colors.primary },
              ]}
            >
              {isGuest
                ? "Guest account"
                : "Registered account"}
            </Text>
          </View>
        </View>

        {/* Personal information */}
        <ProfileSection title="Personal information">
          <ProfileField
            label="Full name"
            value={user.fullName}
          />

          <View
            style={{
              height: 1,
              backgroundColor: colors.border,
            }}
          />

          <ProfileField
            label="Email address"
            value={user.email ?? "Not registered"}
          />
        </ProfileSection>

        {/* Appearance preferences */}
        <ProfileSection title="Appearance">
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space(1),
            }}
          >
            <Ionicons
              name="moon-outline"
              size={22}
              color={colors.primary}
            />

            <Text
              style={[
                type.body,
                { color: colors.text },
              ]}
            >
              App theme
            </Text>
          </View>

          <Text
            style={[
              type.caption,
              { color: colors.muted },
            ]}
          >
            Choose how TeeMetric looks on your device.
          </Text>

          <ThemeToggle />
        </ProfileSection>

        {/* Cloud backup status */}
        <ProfileSection title="Cloud backup">
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: space(1.5),
            }}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={26}
              color={colors.muted}
            />

            <View
              style={{
                flex: 1,
                gap: space(0.5),
              }}
            >
              <Text
                style={[
                  type.label,
                  { color: colors.text },
                ]}
              >
                {isGuest
                  ? "Local account"
                  : "Backup unavailable"}
              </Text>

              <Text
                style={[
                  type.caption,
                  { color: colors.muted },
                ]}
              >
                {isGuest
                  ? "Guest data is not backed up to an online account."
                  : "Cloud backup for rounds and golf statistics is not implemented yet."}
              </Text>
            </View>
          </View>
        </ProfileSection>

        {/* Account management */}
        <ProfileSection title="Account">
          {isGuest && (
            <Text
              style={[
                type.body,
                { color: colors.muted },
              ]}
            >
              Exit guest mode to sign in or create a
              TeeMetric account.
            </Text>
          )}

          <Button
            label={
              isGuest
                ? "Exit Guest Mode"
                : "Sign Out"
            }
            variant="secondary"
            icon="log-out-outline"
            loading={signingOut}
            onPress={confirmSignOut}
          />

          <Text
            style={[
              type.caption,
              {
                color: colors.muted,
                textAlign: "center",
              },
            ]}
          >
            {isGuest
              ? "Return to the welcome screen."
              : "Sign back in to access your account."}
          </Text>
        </ProfileSection>

        {/* App information */}
        <View
          style={{
            alignItems: "center",
            gap: space(0.5),
          }}
        >
          <Text
            style={[
              type.label,
              { color: colors.muted },
            ]}
          >
            TeeMetric
          </Text>

          <Text
            style={[
              type.caption,
              { color: colors.muted },
            ]}
          >
            Version 1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
