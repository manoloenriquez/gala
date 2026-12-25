import Image from "next/image";
import Link from "next/link";
import { formatRelativeTime, paths } from "@gala/core";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/states";
import { getApi } from "@/lib/supabase/server";
import { PostDecision, ReportDecision, SuggestionDecision, SuspendUser } from "./controls";

type Props = { searchParams: Promise<{ tab?: string }> };
const TABS = [
  { id: "queue", label: "Pending" },
  { id: "reports", label: "Reports" },
  { id: "suggestions", label: "Place suggestions" },
  { id: "removed", label: "Removed" },
  { id: "log", label: "Audit log" },
] as const;

export default async function AdminPage({ searchParams }: Props) {
  const { tab } = await searchParams;
  const view = TABS.find((t) => t.id === tab)?.id ?? "queue";
  const { api } = await getApi();
  const [pending, reports, suggestions] = await Promise.all([
    api.moderation.queue("pending"),
    api.moderation.reports("open"),
    api.moderation.suggestions("pending"),
  ]);
  const counts: Record<string, number> = { queue: pending.length, reports: reports.length, suggestions: suggestions.length };

  return (
    <>
      <h1 className="type-title1">Moderation</h1>
      <p className="mt-1 text-label-2">Review community content before it&apos;s published. Every decision is recorded in the audit log.</p>
      <nav aria-label="Moderation sections" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Link key={t.id} href={t.id === "queue" ? "/admin" : `/admin?tab=${t.id}`} className="chip pressable" data-active={view === t.id} aria-current={view === t.id ? "page" : undefined}>
            {t.label}
            {counts[t.id] ? <span className="rounded-full bg-accent px-1.5 text-xs font-semibold text-on-accent">{counts[t.id]}</span> : null}
          </Link>
        ))}
      </nav>
      <div className="mt-8">
        {view === "queue" && <Queue posts={pending} />}
        {view === "removed" && <Queue posts={await api.moderation.queue("removed")} removed />}
        {view === "reports" && <Reports reports={reports} />}
        {view === "suggestions" && <Suggestions items={suggestions} />}
        {view === "log" && <Log entries={await api.moderation.log(100)} />}
      </div>
    </>
  );
}

function Queue({ posts, removed = false }: { posts: Awaited<ReturnType<Awaited<ReturnType<typeof getApi>>["api"]["moderation"]["queue"]>>; removed?: boolean }) {
  if (!posts.length) return <EmptyState icon="shield" title={removed ? "Nothing removed" : "All caught up"} body={removed ? undefined : "No posts are waiting for review."} />;
  return (
    <ul className="space-y-4">
      {posts.map((p) => (
        <li key={p.id} className="grid gap-4 rounded-2xl bg-surface p-4 shadow-[var(--shadow-float)] md:grid-cols-[140px_1fr_auto]">
          <Link href={paths.post(p.id)} className="relative block aspect-square overflow-hidden rounded-xl bg-muted" style={{ background: p.cover?.color ?? undefined }}>
            {p.cover && <Image src={p.cover.url} alt="" fill sizes="140px" className="object-cover" />}
            <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/55 px-1.5 text-[0.6875rem] font-semibold text-white">{p.mediaCount} photo{p.mediaCount === 1 ? "" : "s"}</span>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm text-label-2">
              <Avatar name={p.author.displayName} url={p.author.avatarUrl} size={22} />
              <Link href={paths.profile(p.author.username)} className="font-medium text-label">@{p.author.username}</Link>
              {p.submittedAt && <span>· submitted {formatRelativeTime(p.submittedAt)}</span>}
            </div>
            <Link href={paths.post(p.id)} className="mt-2 block text-lg font-semibold hover:underline">{p.title}</Link>
            <p className="mt-1 line-clamp-3 text-sm text-label-2">{p.caption || <em>No caption</em>}</p>
            {p.rejectionReason && <p className="mt-2 text-sm">Reason: {p.rejectionReason}</p>}
            <div className="mt-3"><SuspendUser userId={p.author.id} username={p.author.username} /></div>
          </div>
          <PostDecision postId={p.id} mode={removed ? "removed" : "pending"} />
        </li>
      ))}
    </ul>
  );
}

function Reports({ reports }: { reports: Awaited<ReturnType<Awaited<ReturnType<typeof getApi>>["api"]["moderation"]["reports"]>> }) {
  if (!reports.length) return <EmptyState icon="flag" title="No open reports" />;
  return (
    <ul className="space-y-4">
      {reports.map((r) => (
        <li key={r.id} className="grid gap-4 rounded-2xl bg-surface p-4 shadow-[var(--shadow-float)] md:grid-cols-[100px_1fr_auto]">
          <Link href={paths.post(r.post.id)} className="relative block aspect-square overflow-hidden rounded-xl bg-muted">
            {r.post.cover && <Image src={r.post.cover.url} alt="" fill sizes="100px" className="object-cover" />}
          </Link>
          <div className="min-w-0">
            <p className="text-sm text-label-2">
              <span className="rounded-full bg-accent-soft px-2 py-0.5 font-semibold capitalize text-accent">{r.reason}</span> · reported by @{r.reporter?.username ?? "deleted user"} · {formatRelativeTime(r.createdAt)}
            </p>
            <Link href={paths.post(r.post.id)} className="mt-2 block font-semibold hover:underline">{r.post.title}</Link>
            <p className="text-sm text-label-2">by @{r.post.author?.username} · currently {r.post.status}</p>
            {r.details && <blockquote className="mt-2 border-l-2 border-separator-strong pl-3 text-sm">{r.details}</blockquote>}
          </div>
          <ReportDecision reportId={r.id} canRemove={r.post.status === "published"} />
        </li>
      ))}
    </ul>
  );
}

function Suggestions({ items }: { items: Awaited<ReturnType<Awaited<ReturnType<typeof getApi>>["api"]["moderation"]["suggestions"]>> }) {
  if (!items.length) return <EmptyState icon="pin" title="No place suggestions" />;
  return (
    <ul className="space-y-4">
      {items.map((s) => (
        <li key={s.id} className="grid gap-4 rounded-2xl bg-surface p-4 shadow-[var(--shadow-float)] md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-lg font-semibold">{s.name}</p>
            <p className="text-sm text-label-2">{[s.category, s.neighborhood, s.address].filter(Boolean).join(" · ") || "No details"}</p>
            {s.notes && <p className="mt-2 text-sm">{s.notes}</p>}
            <p className="mt-2 text-xs text-label-3">Suggested by @{s.submittedBy ?? "deleted user"} · {formatRelativeTime(s.createdAt)}</p>
          </div>
          <SuggestionDecision id={s.id} />
        </li>
      ))}
    </ul>
  );
}

function Log({ entries }: { entries: Awaited<ReturnType<Awaited<ReturnType<typeof getApi>>["api"]["moderation"]["log"]>> }) {
  if (!entries.length) return <EmptyState icon="shield" title="No actions yet" />;
  return (
    <div className="overflow-x-auto rounded-2xl bg-surface shadow-[var(--shadow-float)]">
      <table className="w-full text-left text-sm">
        <thead className="text-label-2">
          <tr className="border-b border-separator">
            <th scope="col" className="px-4 py-3 font-medium">When</th>
            <th scope="col" className="px-4 py-3 font-medium">Moderator</th>
            <th scope="col" className="px-4 py-3 font-medium">Action</th>
            <th scope="col" className="px-4 py-3 font-medium">Target</th>
            <th scope="col" className="px-4 py-3 font-medium">Reason</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} className="border-b border-separator last:border-0">
              <td className="whitespace-nowrap px-4 py-3 text-label-2"><time dateTime={e.createdAt}>{new Date(e.createdAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</time></td>
              <td className="px-4 py-3">@{e.actor ?? "deleted"}</td>
              <td className="px-4 py-3 font-medium">{e.action.replace(/_/g, " ")}</td>
              <td className="px-4 py-3">
                {e.targetType === "post" ? <Link href={paths.post(e.targetId)} className="text-accent">post</Link> : e.targetType}
              </td>
              <td className="px-4 py-3 text-label-2">{e.reason ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
