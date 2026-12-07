// rounds.tsx — the golfer's saved rounds, kept on the phone with AsyncStorage (one list per
// account). Guests' rounds stay in memory and are forgotten when the app closes, like their bag.
//
// Saving a round from anywhere (manual entry today, the in-round Scorecard later):
//   const { saveRound } = useRounds();
//   await saveRound(round);                       // insert or update by id
//   router.push({ pathname: "/round/summary", params: { id: round.id } });
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Round } from "@/types/round";
import { byNewest } from "@/utils/scoring";
import { useSession, type User } from "./session";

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

export function RoundsProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const key = userKey(user);
  // Rounds belong to the user they were loaded for; a different key means "still loading".
  const [store, setStore] = useState<{ key: string | null; rounds: Round[] }>({
    key: null,
    rounds: NO_ROUNDS,
  });

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    loadRounds(key).then((rounds) => {
      if (!cancelled) setStore({ key, rounds });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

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
    saveRound: (round) =>
      commit([round, ...rounds.filter((r) => r.id !== round.id)].sort(byNewest)),
    deleteRound: (id) => commit(rounds.filter((r) => r.id !== id)),
  };

  return <RoundsContext.Provider value={value}>{children}</RoundsContext.Provider>;
}

export function useRounds(): Rounds {
  const rounds = useContext(RoundsContext);
  if (!rounds) throw new Error("useRounds must be used inside <RoundsProvider>");
  return rounds;
}
