"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { MEDIA_LIMITS, avatarPath, type Profile } from "@gala/core";
import { deleteAccountAction, updateProfileAction } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { browserApi } from "@/lib/supabase/client";
import { compressImage, randomId } from "@/lib/image";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatar, setAvatar] = useState<{ path: string | null; url: string | null }>({ path: profile.avatarPath, url: profile.avatarUrl });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function onAvatar(f: File | undefined) {
    if (!f) return;
    setMessage(null);
    setUploading(true);
    try {
      const { blob } = await compressImage(f, 512);
      const path = avatarPath(profile.id, randomId());
      await browserApi().uploadAvatar(path, blob);
      setAvatar({ path, url: browserApi().avatarUrl(path) });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      method="post"
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        start(async () => {
          const res = await updateProfileAction({ username, displayName, bio }, avatar.path !== profile.avatarPath ? avatar.path : undefined);
          if (!res.ok) {
            setFields(res.fields ?? {});
            setMessage({ ok: false, text: res.error });
          } else {
            setFields({});
            setMessage({ ok: true, text: "Profile updated." });
            router.refresh();
          }
        });
      }}
    >
      <div className="flex items-center gap-4">
        <Avatar name={displayName || "?"} url={avatar.url} size={72} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => file.current?.click()} disabled={uploading} className="pressable btn btn-secondary">
            {uploading ? "Uploading…" : "Change photo"}
          </button>
          {avatar.path && (
            <button type="button" onClick={() => setAvatar({ path: null, url: null })} className="pressable btn btn-ghost">Remove</button>
          )}
          <input ref={file} type="file" accept={MEDIA_LIMITS.acceptedInputMimeTypes.join(",")} className="sr-only" onChange={(e) => onAvatar(e.target.files?.[0])} aria-label="Upload profile photo" />
        </div>
      </div>
      <div>
        <label htmlFor="displayName" className="mb-1 block text-sm font-medium">Display name</label>
        <input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} className="field" aria-invalid={Boolean(fields.displayName)} />
        {fields.displayName && <p className="mt-1 text-sm text-danger">{fields.displayName}</p>}
      </div>
      <div>
        <label htmlFor="username" className="mb-1 block text-sm font-medium">Username</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-label-3">@</span>
          <input id="username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={24} pattern="[a-z0-9_]{3,24}" className="field !pl-8" aria-invalid={Boolean(fields.username)} aria-describedby="username-help" />
        </div>
        <p id="username-help" className={`mt-1 text-sm ${fields.username ? "text-danger" : "text-label-3"}`}>{fields.username ?? "3–24 lowercase letters, numbers or underscores."}</p>
      </div>
      <div>
        <label htmlFor="bio" className="mb-1 block text-sm font-medium">Bio</label>
        <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} rows={3} className="field" />
        <p className="mt-1 text-right text-xs text-label-3">{bio.length}/160</p>
      </div>
      {message && <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-success" : "text-danger"}`}>{message.text}</p>}
      <button type="submit" disabled={pending || uploading} className="pressable btn btn-primary">{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="pressable btn btn-danger">Delete my account…</button>;
  return (
    <form
      method="post"
      className="space-y-3 rounded-2xl bg-muted p-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await deleteAccountAction(text);
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <label htmlFor="confirm-delete" className="block text-sm">Type <strong>DELETE</strong> to confirm.</label>
      <input id="confirm-delete" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className="field" />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={text !== "DELETE" || pending} className="pressable btn btn-danger">{pending ? "Deleting…" : "Permanently delete"}</button>
        <button type="button" onClick={() => setOpen(false)} className="pressable btn btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
