import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import type { Profile } from "@gala/core";
import { api, supabase } from "@/lib/supabase";

interface AuthState {
  session: Session | null;
  userId: string | null;
  ready: boolean;
  profile: Profile | null;
  isModerator: boolean;
  suspended: boolean;
  /** Returns true when signed in; otherwise opens the sign-in sheet and returns false. */
  requireAuth: (reason?: string) => boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // Viewer-specific fields (saved state, private collections) change with identity.
      qc.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const userId = session?.user.id ?? null;
  const profileQ = useQuery({
    queryKey: ["me", userId],
    queryFn: () => api.profileById(userId!),
    enabled: !!userId,
  });
  const statusQ = useQuery({
    queryKey: ["me-status", userId],
    queryFn: () => api.accountStatus(),
    enabled: !!userId,
  });

  const requireAuth = useCallback(
    (reason?: string) => {
      if (userId) return true;
      router.push({ pathname: "/auth", params: reason ? { reason } : {} });
      return false;
    },
    [userId],
  );

  const value = useMemo<AuthState>(
    () => ({
      session,
      userId,
      ready,
      profile: profileQ.data ?? null,
      isModerator: statusQ.data?.isModerator ?? false,
      suspended: Boolean(statusQ.data?.suspendedAt),
      requireAuth,
      signOut: async () => {
        await supabase.auth.signOut();
        qc.clear();
      },
      refreshProfile: () => void profileQ.refetch(),
    }),
    [session, userId, ready, profileQ, statusQ.data, requireAuth, qc],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
