import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { byBagOrder, MAX_CLUBS } from "./clubs";
import { useSession, type User } from "./session";

export type BagClub = {
  clubId: string;
  carryYds: number | null;
  loft: number | null;
};

export type ClubDetails = Pick<BagClub, "carryYds" | "loft">;

type Bag = {
  clubs: BagClub[];
  loading: boolean;
  full: boolean;
  has: (clubId: string) => boolean;
  addClub: (clubId: string, details: ClubDetails) => void;
  updateClub: (clubId: string, details: ClubDetails) => void;
  removeClub: (clubId: string) => void;
};

const BagContext = createContext<Bag | null>(null);

const NO_CLUBS: BagClub[] = [];

const storageKey = (userKey: string) => `bag:${userKey}:v1`;

function userKey(user: User | null): string | null {
  if (!user) return null;
  return user.isGuest ? "guest" : (user.email ?? "account");
}

async function loadBag(key: string): Promise<BagClub[]> {
  if (key === "guest") return [];
  try {
    const saved = await AsyncStorage.getItem(storageKey(key));
    if (!saved) return [];
    return (JSON.parse(saved) as BagClub[]).map((c) => ({ ...c, loft: c.loft ?? null }));
  } catch {
    return [];
  }
}

function saveBag(key: string, clubs: BagClub[]) {
  if (key === "guest") return;
  AsyncStorage.setItem(storageKey(key), JSON.stringify(clubs)).catch(() => {});
}

export function BagProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const key = userKey(user);
  const [bags, setBags] = useState<Record<string, BagClub[]>>({});

  const loaded = key !== null && key in bags;

  useEffect(() => {
    if (key === null || loaded) return;
    let cancelled = false;
    loadBag(key).then((clubs) => {
      if (cancelled) return;
      setBags((current) => (key in current ? current : { ...current, [key]: clubs }));
    });
    return () => {
      cancelled = true;
    };
  }, [key, loaded]);

  const [prevKey, setPrevKey] = useState(key);
  if (key !== prevKey) {
    setPrevKey(key);
    if (prevKey === "guest" && "guest" in bags) {
      const rest = { ...bags };
      delete rest.guest;
      setBags(rest);
    }
  }

  function change(update: (clubs: BagClub[]) => BagClub[]) {
    if (key === null) return;
    setBags((current) => {
      const before = current[key];
      if (!before) return current;
      const after = update(before);
      if (after === before) return current;
      saveBag(key, after);
      return { ...current, [key]: after };
    });
  }

  const clubs = (key !== null && bags[key]) || NO_CLUBS;

  const value: Bag = {
    clubs,
    loading: key !== null && !loaded,
    full: clubs.length >= MAX_CLUBS,
    has: (clubId) => clubs.some((c) => c.clubId === clubId),
    addClub: (clubId, details) =>
      change((list) =>
        list.length >= MAX_CLUBS || list.some((c) => c.clubId === clubId)
          ? list
          : [...list, { clubId, ...details }].sort(byBagOrder),
      ),
    updateClub: (clubId, details) =>
      change((list) => list.map((c) => (c.clubId === clubId ? { ...c, ...details } : c))),
    removeClub: (clubId) => change((list) => list.filter((c) => c.clubId !== clubId)),
  };

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): Bag {
  const bag = useContext(BagContext);
  if (!bag) throw new Error("useBag must be used inside <BagProvider>");
  return bag;
}
