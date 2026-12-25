import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@gala/database";
import { createGalaApi } from "@gala/core";
import { env } from "@/lib/env";

/** Per-request Supabase client bound to the user's auth cookies (anon key + RLS; never the service role). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** Request-scoped API + current user. `getUser()` validates the JWT with Supabase Auth. */
export const getApi = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, api: createGalaApi(supabase, env.supabaseUrl), user };
});

export const getViewer = cache(async () => {
  const { api, user } = await getApi();
  if (!user) return null;
  const [profile, status] = await Promise.all([api.profileById(user.id), api.accountStatus()]);
  if (!profile) return null;
  return { user, profile, isModerator: status.isModerator, suspendedAt: status.suspendedAt };
});
