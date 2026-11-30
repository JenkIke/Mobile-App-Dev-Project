// session.tsx — who is signed in. Accounts live in Supabase Auth; guests are local only and
// are forgotten when the app closes. Signed-in users stay signed in between launches.
import { type Session as SupabaseSession } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./supabase";

export type User = {
  name: string;
  email: string | null; // null for guests
  isGuest: boolean;
};

export type SignUpResult = {
  /** true when Supabase "Confirm email" is on: the user must click the emailed link first */
  needsEmailConfirmation: boolean;
};

type Session = {
  user: User | null;
  /** true until the saved login has been checked on startup */
  loading: boolean;
  /** Throws an Error with a readable message on failure */
  signIn: (email: string, password: string) => Promise<void>;
  /** Throws an Error with a readable message on failure */
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>;
  /** Sends the confirmation email again. Throws on failure (e.g. sent too recently). */
  resendConfirmation: (email: string) => Promise<void>;
  signInAsGuest: () => void;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

/** "evgeny.k@mail.com" -> "Evgeny" */
function nameFromEmail(email: string): string {
  const first = email.split("@")[0].split(/[._-]/)[0];
  return first ? first[0].toUpperCase() + first.slice(1) : "Golfer";
}

function toUser(session: SupabaseSession | null): User | null {
  if (!session) return null;
  const email = session.user.email ?? "";
  const fullName = session.user.user_metadata?.full_name as string | undefined;
  const firstName = fullName?.trim().split(/\s+/)[0];
  return { name: firstName || nameFromEmail(email), email, isGuest: false };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<User | null>(null);
  const [guest, setGuest] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore the saved login, then follow sign-in / sign-out / token refresh events
    supabase.auth
      .getSession()
      .then(({ data }) => setAccount(toUser(data.session)))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccount(toUser(session));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<Session>(
    () => ({
      user: account ?? guest,
      loading,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
        setGuest(null);
      },
      signUp: async (name, email, password) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) throw new Error(error.message);
        if (data.session) setGuest(null);
        return { needsEmailConfirmation: !data.session };
      },
      resendConfirmation: async (email) => {
        const { error } = await supabase.auth.resend({ type: "signup", email });
        if (error) throw new Error(error.message);
      },
      signInAsGuest: () => setGuest({ name: "Golfer", email: null, isGuest: true }),
      signOut: async () => {
        setGuest(null);
        if (account) await supabase.auth.signOut();
      },
    }),
    [account, guest, loading],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside <SessionProvider>");
  return session;
}
