import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOutAction } from "@/app/actions";
import { getViewer } from "@/lib/supabase/server";
import { DeleteAccount, ProfileForm } from "./forms";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/settings");
  return (
    <div className="mx-auto max-w-2xl px-4 pt-8 md:px-8 md:pt-14">
      <h1 className="type-title1">Settings</h1>
      {viewer.suspendedAt && (
        <p role="status" className="mt-4 rounded-xl bg-accent-soft p-3 text-sm">
          Your account is limited: you can browse, but posting and saving are paused. Contact support if you think this is a mistake.
        </p>
      )}
      <section className="mt-8" aria-labelledby="profile-h">
        <h2 id="profile-h" className="type-eyebrow mb-4">Profile</h2>
        <ProfileForm profile={viewer.profile} />
      </section>
      <section className="mt-12 border-t border-separator pt-8" aria-labelledby="account-h">
        <h2 id="account-h" className="type-eyebrow mb-1">Account</h2>
        <p className="mb-4 text-sm text-label-2">Signed in as {viewer.user.email}</p>
        <form action={signOutAction}>
          <button type="submit" className="pressable btn btn-secondary">Sign out</button>
        </form>
      </section>
      <section className="mt-12 border-t border-separator pt-8" aria-labelledby="danger-h">
        <h2 id="danger-h" className="type-eyebrow mb-1 !text-danger">Delete account</h2>
        <p className="mb-4 text-sm text-label-2">
          Permanently deletes your profile, posts, photos, saves and collections. Reports you filed are kept anonymously for safety. This can&apos;t be undone.
        </p>
        <DeleteAccount />
      </section>
    </div>
  );
}
