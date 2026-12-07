// profile.ts — golfer information and preferences.

export type DistanceUnit = "yards" | "metres";

export type Profile = {
  id: string | null;
  display_name: string;
  handicap: number | null;
  preferred_units: DistanceUnit;
  avatar_url: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ProfileUpdate = {
  display_name: string;
  handicap: number | null;
  preferred_units: DistanceUnit;
};

export type ProfileForm = {
  displayName: string;
  handicap: string;
  preferredUnits: DistanceUnit;
};
