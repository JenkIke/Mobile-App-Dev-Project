// profileValidation.ts — validation for editable golfer information.

import type {
  ProfileForm,
  ProfileUpdate,
} from "@/types/profile";

export function validateProfile(
  form: ProfileForm
): string | null {
  const name = form.displayName.trim();
  const handicap = form.handicap.trim();

  if (!name) {
    return "Enter your name.";
  }

  if (name.length > 80) {
    return "Name must be 80 characters or fewer.";
  }

  // Handicap is optional.
  if (handicap !== "") {
    if (!/^-?\d+(\.\d)?$/.test(handicap)) {
      return "Enter a valid handicap with up to one decimal place.";
    }

    const value = Number(handicap);

    if (!Number.isFinite(value)) {
      return "Enter a valid handicap.";
    }

    if (value < -54 || value > 54) {
      return "Handicap must be between -54 and 54.";
    }
  }

  if (
    form.preferredUnits !== "yards" &&
    form.preferredUnits !== "metres"
  ) {
    return "Select a distance unit.";
  }

  return null;
}

export function toProfileUpdate(
  form: ProfileForm
): ProfileUpdate {
  return {
    display_name: form.displayName.trim(),

    handicap:
      form.handicap.trim() === ""
        ? null
        : Number(form.handicap),

    preferred_units: form.preferredUnits,
  };
}
