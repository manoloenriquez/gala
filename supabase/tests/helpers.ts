import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../packages/database/src";

const root = join(__dirname, "..", "..");

function localEnv() {
  const out = execFileSync(join(root, "node_modules/.bin/supabase"), ["status", "-o", "env"], { cwd: root, encoding: "utf8" });
  const env = Object.fromEntries(
    out.split("\n").map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m![1], m![2]]),
  );
  if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(env.API_URL ?? "")) throw new Error("RLS tests only run against the local stack");
  return { url: env.API_URL as string, anon: env.ANON_KEY as string, service: env.SERVICE_ROLE_KEY as string };
}

export const ENV = localEnv();
export const DEV_PASSWORD = "gala-dev-password";
export type Client = SupabaseClient<Database>;

export const anon = (): Client => createClient<Database>(ENV.url, ENV.anon, { auth: { persistSession: false, autoRefreshToken: false } });
/** Test-only privileged client for fixtures (e.g. reading rows RLS hides). Never used by apps. */
export const service = (): Client => createClient<Database>(ENV.url, ENV.service, { auth: { persistSession: false, autoRefreshToken: false } });

export async function signIn(email: string, password = DEV_PASSWORD): Promise<Client> {
  const c = anon();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return c;
}

let n = 0;
export async function freshUser(label: string): Promise<{ client: Client; id: string; email: string }> {
  const email = `${label}-${Date.now()}-${n++}@test.gala.test`;
  const c = anon();
  const { data, error } = await c.auth.signUp({ email, password: DEV_PASSWORD, options: { data: { display_name: label } } });
  if (error || !data.user || !data.session) throw new Error(`sign up ${email}: ${error?.message ?? "no session"}`);
  return { client: c, id: data.user.id, email };
}

export async function uid(c: Client) {
  const { data } = await c.auth.getUser();
  return data.user!.id;
}

/** A tiny valid JPEG (1×1) for upload tests. */
export const TINY_JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
  "base64",
);
