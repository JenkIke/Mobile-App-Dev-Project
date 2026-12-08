// rounds.tsx — the golfer's saved rounds, kept on the phone with AsyncStorage (one list per
// account). Guests' rounds stay in memory and are forgotten when the app closes, like their bag.
//
// Signed-in accounts also get a copy in Supabase (tables rounds + hole_scores, see
// supabase/migrations/20261207000000_user_data.sql). The phone copy comes first, so saving works
// with no signal; each save is uploaded straight after, and opening the app uploads anything
// that didn't make it and downloads rounds saved on another phone.
//
// Saving a round from anywhere (manual entry today, the in-round Scorecard later):
//   const { saveRound } = useRounds();
//   await saveRound(round);                       // insert or update by id
//   router.push({ pathname: "/round/summary", params: { id: round.id } });
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { HoleScore, Round } from "@/types/round";
import { byNewest, totalPar, totalStrokes } from "@/utils/scoring";
import { useSession, type User } from "./session";
import { supabase } from "./supabase";

type Rounds = {
  /** Newest first */
  rounds: Round[];
  loading: boolean;
  getRound: (id: string) => Round | undefined;
  /** Adds the round, or replaces the saved round with the same id. Throws if it can't be saved. */
  saveRound: (round: Round) => Promise<void>;
  /** Throws if it can't be saved */
  deleteRound: (id: string) => Promise<void>;
};

const RoundsContext = createContext<Rounds | null>(null);

const NO_ROUNDS: Round[] = [];
const GUEST = "guest";

const storageKey = (userKey: string) => `rounds:${userKey}:v1`;

function userKey(user: User | null): string | null {
  if (!user) return null;
  return user.isGuest ? GUEST : (user.id ?? user.email ?? "account");
}

/** A new id for a round, unique on this phone */
export function newRoundId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isRound(value: unknown): value is Round {
  const r = value as Round;
  return (
    !!r && typeof r.id === "string" && typeof r.playedOn === "string" && Array.isArray(r.holes)
  );
}

async function loadRounds(key: string): Promise<Round[]> {
  if (key === GUEST) return [];
  try {
    const saved = await AsyncStorage.getItem(storageKey(key));
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter(isRound).sort(byNewest) : [];
  } catch (e) {
    console.warn("Couldn't load saved rounds:", e);
    return [];
  }
}

async function persist(key: string, rounds: Round[]) {
  if (key === GUEST) return;
  try {
    await AsyncStorage.setItem(storageKey(key), JSON.stringify(rounds));
  } catch {
    throw new Error("Couldn't save to this phone. Check that it has free space and try again.");
  }
}

// ---------- Cloud copy in Supabase (signed-in accounts only) ----------

/** Ids of the rounds known to be in Supabase, so one deleted on another phone isn't re-uploaded */
const syncedKey = (userKey: string) => `rounds:${userKey}:synced:v1`;

async function loadSynced(key: string): Promise<Set<string>> {
  try {
    const saved = await AsyncStorage.getItem(syncedKey(key));
    return new Set(saved ? (JSON.parse(saved) as string[]) : []);
  } catch {
    return new Set();
  }
}

async function addSynced(key: string, ids: string[], replace = false) {
  const synced = replace ? new Set<string>() : await loadSynced(key);
  ids.forEach((id) => synced.add(id));
  await AsyncStorage.setItem(syncedKey(key), JSON.stringify([...synced])).catch(() => {});
}

type RoundRow = {
  id: string;
  course_id: string | null;
  course_name: string;
  played_on: string;
  holes_played: Round["holesPlayed"];
  tees: string | null;
  total_score: number;
  total_par: number;
  created_at: string;
  updated_at: string;
};

type HoleRow = {
  round_id: string;
  hole_number: number;
  par: number;
  yards: number | null;
  strokes: number | null;
  putts: number | null;
  fairway_hit: boolean | null;
  gir: boolean | null;
  picked_up: boolean;
  track: HoleScore["track"] | null;
};

/** Keeps a number inside the range the database accepts */
const within = (n: number | null, min: number, max: number) =>
  n == null ? null : Math.min(Math.max(n, min), max);

function toRows(round: Round): { round: RoundRow; holes: HoleRow[] } {
  return {
    round: {
      id: round.id,
      course_id: round.courseId,
      course_name: round.courseName,
      played_on: round.playedOn,
      holes_played: round.holesPlayed,
      tees: round.tees,
      total_score: totalStrokes(round.holes),
      total_par: totalPar(round.holes),
      created_at: round.createdAt,
      updated_at: round.updatedAt,
    },
    holes: round.holes.map((h) => ({
      round_id: round.id,
      hole_number: h.number,
      par: within(h.par, 3, 6) ?? 4,
      yards: h.yards != null && h.yards >= 1 ? within(h.yards, 1, 1000) : null,
      strokes: within(h.strokes, 1, 20),
      putts: within(h.putts, 0, 20),
      fairway_hit: h.fairwayHit,
      gir: h.gir,
      picked_up: !!h.pickedUp,
      track: h.track ?? null,
    })),
  };
}

function fromRows(row: RoundRow & { hole_scores: HoleRow[] | null }): Round {
  return {
    id: row.id,
    courseName: row.course_name,
    courseId: row.course_id,
    playedOn: row.played_on,
    holesPlayed: row.holes_played,
    tees: row.tees,
    holes: (row.hole_scores ?? [])
      .sort((a, b) => a.hole_number - b.hole_number)
      .map((h) => ({
        number: h.hole_number,
        par: h.par,
        yards: h.yards,
        strokes: h.strokes,
        putts: h.putts,
        fairwayHit: h.fairway_hit,
        gir: h.gir,
        ...(h.picked_up && { pickedUp: true }),
        ...(h.track && { track: h.track }),
      })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Saves the round and its holes to Supabase. Throws when it can't (e.g. no signal). */
async function uploadRound(round: Round) {
  const rows = toRows(round);
  const saved = await supabase.from("rounds").upsert(rows.round);
  if (saved.error) throw new Error(saved.error.message);
  const holes = await supabase
    .from("hole_scores")
    .upsert(rows.holes, { onConflict: "round_id,hole_number" });
  if (holes.error) throw new Error(holes.error.message);
  // Holes taken out of the round when it was edited
  const kept = rows.holes.map((h) => h.hole_number);
  const removed = await supabase
    .from("hole_scores")
    .delete()
    .eq("round_id", round.id)
    .not("hole_number", "in", `(${kept.join(",") || 0})`);
  if (removed.error) throw new Error(removed.error.message);
}

/** Every round of the signed-in account in Supabase, with its holes */
async function downloadRounds(): Promise<Round[]> {
  const { data, error } = await supabase.from("rounds").select("*, hole_scores(*)");
  if (error) throw new Error(error.message);
  return (data as (RoundRow & { hole_scores: HoleRow[] | null })[]).map(fromRows);
}

/**
 * Brings the phone and Supabase together: rounds only on the phone (saved with no signal, or
 * before cloud saving existed) and rounds changed on the phone since are uploaded; rounds from
 * Supabase are added. A round that was uploaded before but is gone from Supabase was deleted on
 * another phone, so it's dropped here too.
 */
async function syncRounds(key: string, local: Round[]): Promise<Round[]> {
  const [remote, synced] = await Promise.all([downloadRounds(), loadSynced(key)]);
  const remoteById = new Map(remote.map((r) => [r.id, r]));
  const upload = local.filter((r) => {
    const cloud = remoteById.get(r.id);
    if (!cloud) return !synced.has(r.id);
    return Date.parse(r.updatedAt) > Date.parse(cloud.updatedAt);
  });
  const uploaded: Round[] = [];
  for (const round of upload) {
    try {
      await uploadRound(round);
      uploaded.push(round);
    } catch (e) {
      console.warn("Couldn't upload a round:", e);
    }
  }
  const failed = upload.filter((r) => !uploaded.includes(r));
  const merged = [...remote.filter((r) => !upload.some((u) => u.id === r.id)), ...upload].sort(
    byNewest,
  );
  await addSynced(
    key,
    merged.filter((r) => !failed.includes(r)).map((r) => r.id),
    true,
  );
  return merged;
}

export function RoundsProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const key = userKey(user);
  // Rounds belong to the user they were loaded for; a different key means "still loading".
  const [store, setStore] = useState<{ key: string | null; rounds: Round[] }>({
    key: null,
    rounds: NO_ROUNDS,
  });

  // Guests have no account to save to, so only signed-in users get the cloud copy
  const cloud = !!user && !user.isGuest && !!user.id;

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    loadRounds(key).then(async (local) => {
      if (cancelled) return;
      // Show what's on the phone straight away, then catch up with Supabase
      setStore({ key, rounds: local });
      if (!cloud) return;
      try {
        const synced = await syncRounds(key, local);
        if (cancelled) return;
        // Keep any round saved while the sync was running
        setStore((current) => {
          if (current.key !== key) return current;
          const savedMeanwhile = current.rounds.filter(
            (r) => !local.includes(r) && !synced.some((s) => s.id === r.id),
          );
          const next = [...savedMeanwhile, ...synced].sort(byNewest);
          persist(key, next).catch(() => {});
          return { key, rounds: next };
        });
      } catch (e) {
        // No signal or Supabase is down: carry on with the phone copy
        console.warn("Couldn't sync rounds:", e);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [key, cloud]);

  const ready = key !== null && store.key === key;
  const rounds = ready ? store.rounds : NO_ROUNDS;

  async function commit(next: Round[]) {
    if (!ready || key === null) throw new Error("Your rounds are still loading. Try again.");
    await persist(key, next);
    setStore({ key, rounds: next });
  }

  const value: Rounds = {
    rounds,
    loading: key !== null && !ready,
    getRound: (id) => rounds.find((r) => r.id === id),
    saveRound: async (round) => {
      await commit([round, ...rounds.filter((r) => r.id !== round.id)].sort(byNewest));
      // Upload in the background: the round is already safe on the phone, and with no signal
      // the next app start uploads it
      if (cloud && key !== null) {
        uploadRound(round)
          .then(() => addSynced(key, [round.id]))
          .catch((e) => console.warn("Round saved on the phone only for now:", e));
      }
    },
    deleteRound: async (id) => {
      // Delete from Supabase first, otherwise the next sync would bring the round back
      if (cloud) {
        const { error } = await supabase.from("rounds").delete().eq("id", id);
        if (error)
          throw new Error("Couldn't delete the round. Check your connection and try again.");
      }
      await commit(rounds.filter((r) => r.id !== id));
    },
  };

  return <RoundsContext.Provider value={value}>{children}</RoundsContext.Provider>;
}

export function useRounds(): Rounds {
  const rounds = useContext(RoundsContext);
  if (!rounds) throw new Error("useRounds must be used inside <RoundsProvider>");
  return rounds;
}
