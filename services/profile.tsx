// profile.tsx — shared golfer profile state.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode, } from "react";
import type { DistanceUnit, Profile, ProfileUpdate, } from "@/types/profile";
import { useSession } from "./session";
import { supabase } from "./supabase";

const GUEST_PROFILE_KEY = "teemetric:profile:guest";

function accountCacheKey(id: string) {
  return `teemetric:profile:${id}`;
}

type ProfileContextValue = {
  profile: Profile | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  cached: boolean;

  refreshProfile: () => void;

  updateProfile: (
    changes: ProfileUpdate
  ) => Promise<void>;
};

const ProfileContext =
  createContext<ProfileContextValue | null>(null);

function createDefaultProfile(
  id: string | null,
  name: string
): Profile {
  return {
    id,
    display_name: name || "Golfer",
    handicap: null,
    preferred_units: "yards",
    avatar_url: null,
  };
}

// Give each account its own provider instance.
// This prevents stale profile information from
// being shared when the active user changes.
export function ProfileProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useSession();

  const ownerKey = !user
    ? "signed-out"
    : user.isGuest
      ? "guest"
      : user.id ?? "signed-out";

  return (
    <ProfileStateProvider key={ownerKey}>
      {children}
    </ProfileStateProvider>
  );
}

function ProfileStateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useSession();

  const id = user?.id ?? null;
  const isGuest = user?.isGuest ?? false;
  const hasUser = user !== null;
  const fallbackName = user?.name ?? "Golfer";

  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [loading, setLoading] =
    useState(hasUser);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [cached, setCached] =
    useState(false);

  const [refreshCount, setRefreshCount] =
    useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!hasUser) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setCached(false);

      if (isGuest) {
        try {
          const stored = await AsyncStorage.getItem(
            GUEST_PROFILE_KEY
          );

          const guestProfile: Profile = stored
            ? JSON.parse(stored)
            : createDefaultProfile(
                null,
                "Guest Golfer"
              );

          if (active) {
            setProfile({
              ...guestProfile,
              id: null,
            });
          }
        } catch {
          if (active) {
            setError(
              "Couldn't load guest preferences. Try again."
            );
          }
        } finally {
          if (active) setLoading(false);
        }

        return;
      }

      if (!id) {
        if (active) {
          setError("No authenticated user ID.");
          setLoading(false);
        }

        return;
      }

      const cacheKey = accountCacheKey(id);
      let localProfile: Profile | null = null;

      // Read the local cache first.
      try {
        const stored = await AsyncStorage.getItem(
          cacheKey
        );

        if (stored) {
          const parsed = JSON.parse(stored) as Profile;

          if (parsed.id === id) {
            localProfile = parsed;
          }
        }
      } catch {
        // A cache failure must not prevent a
        // request to Supabase.
      }

      if (!active) return;

      if (localProfile) {
        setProfile(localProfile);
        setCached(true);
      }

      // Fetch the latest registered profile.
      try {
        const { data, error: dbError } =
          await supabase
            .from("profiles")
            .select("*")
            .eq("id", id)
            .single();

        if (dbError) {
          throw new Error(dbError.message);
        }

        const loadedProfile = data as Profile;

        if (!active) return;

        setProfile(loadedProfile);
        setCached(false);

        // Local cache is best-effort.
        AsyncStorage.setItem(
          cacheKey,
          JSON.stringify(loadedProfile)
        ).catch(() => {});
      } catch (e) {
        if (!active) return;

        setError(
          localProfile
            ? "Showing your last saved profile. Couldn't connect to Supabase."
            : e instanceof Error
              ? e.message
              : "Couldn't load your profile."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [
    id,
    isGuest,
    hasUser,
    refreshCount,
  ]);

  function refreshProfile() {
    if (!saving && !loading) {
      setRefreshCount((count) => count + 1);
    }
  }

  async function updateProfile(
    changes: ProfileUpdate
  ) {
    if (!user) {
      throw new Error(
        "You must have an active session."
      );
    }

    if (loading || saving) {
      throw new Error(
        "Please finish the current operation."
      );
    }

    setSaving(true);

    try {
      if (user.isGuest) {
        const updated: Profile = {
          ...(
            profile ??
            createDefaultProfile(null, fallbackName)
          ),
          ...changes,
          id: null,
          updated_at: new Date().toISOString(),
        };

        await AsyncStorage.setItem(
          GUEST_PROFILE_KEY,
          JSON.stringify(updated)
        );

        setProfile(updated);
        setError(null);

        return;
      }

      if (!user.id) {
        throw new Error(
          "No authenticated user ID."
        );
      }

      const { data, error: dbError } =
        await supabase
          .from("profiles")
          .update(changes)
          .eq("id", user.id)
          .select()
          .single();

      if (dbError) {
        throw new Error(dbError.message);
      }

      const updated = data as Profile;

      setProfile(updated);
      setCached(false);
      setError(null);

      // The database save succeeded even if
      // refreshing the local cache fails.
      AsyncStorage.setItem(
        accountCacheKey(user.id),
        JSON.stringify(updated)
      ).catch(() => {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfileContext.Provider
      value={{
        profile,
        loading,
        saving,
        error,
        cached,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile(): ProfileContextValue {
  const context = useContext(ProfileContext);

  if (!context) {
    throw new Error(
      "useProfile must be used inside <ProfileProvider>"
    );
  }

  return context;
}

/** The golfer's distance unit from Profile; yards until the profile has loaded */
export function useUnits(): DistanceUnit {
  return useProfile().profile?.preferred_units ?? "yards";
}
