// Profile — account information, preferences and sign-out.
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, View, ActivityIndicator, Platform, } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import Chip from "@/components/Chip";
import ThemeToggle from "@/components/ThemeToggle";
import { useSession } from "@/services/session";
import { useTheme } from "@/theme";
import Input from "@/components/Input";

import type { ProfileForm } from "@/types/profile";

import {
  validateProfile,
  toProfileUpdate,
} from "@/utils/profileValidation";
import { useProfile } from "@/services/profile";


function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const {
    colors,
    type,
    radius,
    space,
    shadow,
  } = useTheme();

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
        style={[
          type.heading,
          { color: colors.text },
        ]}
      >
        {title}
      </Text>

      {children}
    </View>
  );
}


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
      <Text
        style={[
          type.caption,
          { color: colors.muted },
        ]}
      >
        {label}
      </Text>

      <Text
        style={[
          type.body,
          { color: colors.text },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}


function FieldDivider() {
  const { colors } = useTheme();

  return (
    <View
      style={{
        height: 1,
        backgroundColor: colors.border,
      }}
    />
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

  const {
    profile,
    loading,
    saving,
    error: profileError,
    cached,
    refreshProfile,
    updateProfile,
  } = useProfile();

  const [editing, setEditing] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);

  const [formError, setFormError] =
    useState<string | null>(null);

  const [notice, setNotice] =
    useState<string | null>(null);

  const [form, setForm] =
    useState<ProfileForm>({
      displayName: "",
      handicap: "",
      preferredUnits: "yards",
    });

  if (!user) return null;

  const isGuest = user.isGuest;

  const displayName =
    profile?.display_name ??
    user.name ??
    "Golfer";

  function startEditing() {
    if (!profile || loading || saving) return;

    setForm({
      displayName: profile.display_name,

      handicap:
        profile.handicap === null
          ? ""
          : String(profile.handicap),

      preferredUnits: profile.preferred_units,
    });

    setFormError(null);
    setNotice(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setFormError(null);
  }

  async function handleSave() {
    setFormError(null);
    setNotice(null);

    const problem = validateProfile(form);

    if (problem) {
      setFormError(problem);
      return;
    }

    try {
      await updateProfile(
        toProfileUpdate(form)
      );

      setEditing(false);
      setNotice("Profile updated successfully.");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Couldn't save your profile. Try again."
      );
    }
  }

  function goBack() {
    if (saving || signingOut) return;

    if (editing) {
      Alert.alert(
        "Discard changes?",
        "Your unsaved changes will be lost.",
        [
          {
            text: "Keep Editing",
            style: "cancel",
          },
          {
            text: "Discard",
            style: "destructive",
            onPress: cancelEditing,
          },
        ]
      );

      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);

    try {
      await signOut();

      // RootStack handles navigation
      // when the session changes.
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
      isGuest
        ? "Exit guest mode?"
        : "Sign out?",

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
      edges={["top"]}
      style={{
        flex: 1,
        backgroundColor: colors.bg,
      }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <ScrollView
          contentContainerStyle={{
            padding: screenPadding,
            gap: space(3),
            paddingBottom: space(4),
          }}
          keyboardShouldPersistTaps="handled"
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
              disabled={saving || signingOut}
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
              {editing
                ? "Edit Profile"
                : "My Profile"}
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
              name={displayName}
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
              {displayName}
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
              {user.email ??
                "Playing without an account"}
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


          {/* Loading state */}

          {loading && (
            <View
              style={{
                alignItems: "center",
                gap: space(1),
              }}
            >
              <ActivityIndicator
                color={colors.primary}
              />

              <Text
                style={[
                  type.caption,
                  { color: colors.muted },
                ]}
              >
                Loading profile...
              </Text>
            </View>
          )}


          {/* Profile connection errors */}

          {profileError && (
            <ProfileSection
              title={
                cached
                  ? "Offline profile"
                  : "Profile unavailable"
              }
            >
              <Text
                accessibilityRole="alert"
                style={[
                  type.body,
                  {
                    color: cached
                      ? colors.warning
                      : colors.danger,
                  },
                ]}
              >
                {profileError}
              </Text>

              <Button
                label="Try Again"
                variant="secondary"
                onPress={refreshProfile}
                disabled={
                  loading ||
                  saving ||
                  editing
                }
              />
            </ProfileSection>
          )}


          {/* Successful save message */}

          {notice && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space(1),
                padding: space(2),
                borderRadius: radius.md,
                backgroundColor: colors.tint,
              }}
            >
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={colors.success}
              />

              <Text
                accessibilityLiveRegion="polite"
                style={[
                  type.body,
                  {
                    flex: 1,
                    color: colors.success,
                  },
                ]}
              >
                {notice}
              </Text>
            </View>
          )}


          {/* Personal information */}

          {profile && (
            <ProfileSection
              title="Personal information"
            >
              {editing ? (
                <>

                  <Input
                    label="Name"
                    value={form.displayName}
                    onChangeText={(value) =>
                      setForm((previous) => ({
                        ...previous,
                        displayName: value,
                      }))
                    }
                    placeholder="Your name"
                    autoCapitalize="words"
                    autoComplete="name"
                    maxLength={80}
                    editable={!saving}
                  />

                  <Input
                    label="Email address"
                    value={
                      user.email ??
                      "Not registered"
                    }
                    editable={false}
                    style={{ opacity: 0.65 }}
                  />

                  <Input
                    label="Handicap (optional)"
                    value={form.handicap}
                    onChangeText={(value) =>
                      setForm((previous) => ({
                        ...previous,
                        handicap: value,
                      }))
                    }
                    placeholder="e.g. 14.2"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                    editable={!saving}
                  />

                  <Text
                    style={[
                      type.caption,
                      { color: colors.muted },
                    ]}
                  >
                    Enter your self-reported golf
                    handicap, or leave it blank.
                  </Text>

                  <View
                    style={{ gap: space(1) }}
                  >
                    <Text
                      style={[
                        type.caption,
                        { color: colors.muted },
                      ]}
                    >
                      Preferred distance units
                    </Text>

                    <View
                      style={{
                        flexDirection: "row",
                        gap: space(1),
                      }}
                    >
                      <Chip
                        label="Yards"
                        selected={
                          form.preferredUnits ===
                          "yards"
                        }
                        onPress={() => {
                          if (saving) return;

                          setForm((previous) => ({
                            ...previous,
                            preferredUnits: "yards",
                          }));
                        }}
                      />

                      <Chip
                        label="Metres"
                        selected={
                          form.preferredUnits ===
                          "metres"
                        }
                        onPress={() => {
                          if (saving) return;

                          setForm((previous) => ({
                            ...previous,
                            preferredUnits: "metres",
                          }));
                        }}
                      />
                    </View>
                  </View>

                  {formError && (
                    <Text
                      accessibilityRole="alert"
                      style={[
                        type.body,
                        { color: colors.danger },
                      ]}
                    >
                      {formError}
                    </Text>
                  )}

                  <Button
                    label="Save Changes"
                    variant="accent"
                    loading={saving}
                    onPress={handleSave}
                  />

                  <Button
                    label="Cancel"
                    variant="secondary"
                    disabled={saving}
                    onPress={cancelEditing}
                  />

                </>
              ) : (
                <>

                  <ProfileField
                    label="Name"
                    value={displayName}
                  />

                  <FieldDivider />

                  <ProfileField
                    label="Email address"
                    value={
                      user.email ??
                      "Not registered"
                    }
                  />

                  <FieldDivider />

                  <ProfileField
                    label="Handicap (self-reported)"
                    value={
                      profile.handicap === null
                        ? "Not set"
                        : profile.handicap < 0
                          ? `+${Math.abs(
                            profile.handicap
                          ).toFixed(1)}`
                          : profile.handicap.toFixed(1)
                    }
                  />

                  <FieldDivider />

                  <ProfileField
                    label="Distance units"
                    value={
                      profile.preferred_units ===
                        "yards"
                        ? "Yards"
                        : "Metres"
                    }
                  />

                  <Button
                    label="Edit Profile"
                    variant="secondary"
                    icon="create-outline"
                    disabled={
                      loading ||
                      signingOut
                    }
                    onPress={startEditing}
                  />

                </>
              )}
            </ProfileSection>
          )}


          {!editing && (
            <>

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
                  Choose how TeeMetric looks
                  on your device.
                </Text>

                <ThemeToggle />
              </ProfileSection>


              {/* Storage status */}

              <ProfileSection title="Data storage">
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: space(1.5),
                  }}
                >
                  <Ionicons
                    name={
                      isGuest
                        ? "phone-portrait-outline"
                        : cached
                          ? "cloud-offline-outline"
                          : "cloud-outline"
                    }
                    size={26}
                    color={colors.primary}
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
                        ? "Stored on this device"
                        : cached
                          ? "Cached profile"
                          : profile
                            ? "Online profile"
                            : "Profile unavailable"}
                    </Text>

                    <Text
                      style={[
                        type.caption,
                        { color: colors.muted },
                      ]}
                    >
                      {isGuest
                        ? "Your profile preferences are stored locally."
                        : cached
                          ? "Viewing locally cached account information."
                          : profile
                            ? "Your profile information is stored in your Supabase account."
                            : "Your account information could not be retrieved."}
                    </Text>
                  </View>
                </View>

                <FieldDivider />

                <Text
                  style={[
                    type.caption,
                    { color: colors.muted },
                  ]}
                >
                  Cloud backup for golf rounds
                  and statistics is not available yet.
                </Text>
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
                    Exit guest mode to sign in
                    or create a TeeMetric account.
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
              </ProfileSection>


              {/* Application information */}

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

            </>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}