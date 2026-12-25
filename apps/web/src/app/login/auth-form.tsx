"use client";

import { useActionState, useState } from "react";
import { signInAction, signUpAction, type ActionResult } from "@/app/actions";

export function AuthForm({ next, initialMode }: { next: string; initialMode: "signin" | "signup" }) {
  const [mode, setMode] = useState(initialMode);
  // Controlled so React 19's post-action form reset doesn't wipe what was typed when validation fails.
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [signInState, signIn, signingIn] = useActionState<ActionResult | null, FormData>(signInAction, null);
  const [signUpState, signUp, signingUp] = useActionState<ActionResult | null, FormData>(signUpAction, null);
  const state = mode === "signin" ? signInState : signUpState;
  const pending = signingIn || signingUp;
  const fields = state && !state.ok ? state.fields ?? {} : {};

  return (
    <div>
      <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 rounded-xl bg-muted p-1">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`pressable min-h-10 rounded-[10px] text-sm font-semibold ${mode === m ? "bg-surface shadow-sm" : "text-label-2"}`}
          >
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      <form action={mode === "signin" ? signIn : signUp} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        {mode === "signup" && (
          <div>
            <label htmlFor="displayName" className="mb-1 block text-sm font-medium">Your name</label>
            <input id="displayName" name="displayName" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={40} className="field" aria-invalid={Boolean(fields.displayName)} aria-describedby="displayName-err" />
            {fields.displayName && <p id="displayName-err" className="mt-1 text-sm text-danger">{fields.displayName}</p>}
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
          <input id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className="field" aria-invalid={Boolean(fields.email)} aria-describedby="email-err" />
          {fields.email && <p id="email-err" className="mt-1 text-sm text-danger">{fields.email}</p>}
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
          <input id="password" name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} className="field" aria-invalid={Boolean(fields.password)} aria-describedby="password-err" />
          {fields.password ? (
            <p id="password-err" className="mt-1 text-sm text-danger">{fields.password}</p>
          ) : (
            mode === "signup" && <p className="mt-1 text-xs text-label-3">At least 8 characters.</p>
          )}
        </div>
        {state && !state.ok && !Object.keys(fields).length && <p role="alert" className="text-sm text-danger">{state.error}</p>}
        {mode === "signup" && signUpState?.ok && (
          <p role="status" className="rounded-xl bg-muted p-3 text-sm">Check your email to confirm your account, then sign in.</p>
        )}
        <button type="submit" disabled={pending} className="pressable btn btn-primary w-full">
          {pending ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
        {mode === "signup" && (
          <p className="text-center text-xs text-label-3">
            By creating an account you agree to post only your own photos and honest experiences.
          </p>
        )}
      </form>
    </div>
  );
}
