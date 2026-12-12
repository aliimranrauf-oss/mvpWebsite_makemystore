import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { gmailConfigured, listMail, type MailSummary } from "@/lib/gmail";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Inbox - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const FOLDERS = [
  { key: "inbox", label: "Inbox" },
  { key: "sent", label: "Sent" },
  { key: "all", label: "All mail" },
] as const;

const fmt = (d?: string) => {
  if (!d) return "-";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: { folder?: string; q?: string; pt?: string; sent?: string };
}) {
  if (!isAdmin()) redirect("/admin/login");

  const folder = (FOLDERS.find((f) => f.key === searchParams.folder)?.key || "inbox") as "inbox" | "sent" | "all";
  const q = (searchParams.q || "").trim();

  let items: MailSummary[] = [];
  let next: string | undefined;
  let error: string | null = null;

  if (gmailConfigured()) {
    try {
      const r = await listMail({ folder, q, pageToken: searchParams.pt });
      items = r.items;
      next = r.nextPageToken;
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not load mail.";
    }
  }

  const link = (extra: Record<string, string>) => {
    const u = new URLSearchParams({ folder, ...(q ? { q } : {}), ...extra });
    return `/admin/inbox?${u.toString()}`;
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <AdminNav active="inbox" />

      {!gmailConfigured() && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Gmail is not connected yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN in Vercel
          (Settings → Environment Variables), then redeploy. See GMAIL-SETUP.md.
        </p>
      )}
      {searchParams.sent && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Email sent.
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {gmailConfigured() && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2 text-sm">
              {FOLDERS.map((f) => (
                <Link
                  key={f.key}
                  href={`/admin/inbox?folder=${f.key}`}
                  className={`rounded-full border px-4 py-2 font-medium ${
                    folder === f.key ? "border-mint bg-mint/10 text-mint" : "border-border text-muted hover:text-ink"
                  }`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
            <form method="get" className="flex min-w-[220px] flex-1 gap-2">
              <input type="hidden" name="folder" value={folder} />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search (e.g. customer@gmail.com or a word)"
                className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-mint"
              />
              <button className="rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-white">Search</button>
            </form>
            <Link href="/admin/compose" className="rounded-full border border-border px-4 py-2.5 text-sm font-medium text-ink hover:border-mint/60">
              New email
            </Link>
          </div>

          <div className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {items.length === 0 && !error && <p className="p-6 text-sm text-muted">No emails found.</p>}
            {items.map((m) => (
              <Link
                key={m.id}
                href={`/admin/inbox/${m.id}`}
                className="flex items-start gap-3 px-4 py-3 hover:bg-mint/5"
              >
                <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${m.unread ? "bg-mint" : "bg-transparent"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={`truncate text-sm ${m.unread ? "font-semibold text-ink" : "text-ink"}`}>
                      {folder === "sent" ? `To: ${m.to}` : m.from}
                    </p>
                    <p className="shrink-0 text-xs text-muted">{fmt(m.date)}</p>
                  </div>
                  <p className={`truncate text-sm ${m.unread ? "font-medium text-ink" : "text-ink"}`}>{m.subject}</p>
                  <p className="truncate text-xs text-muted">{m.snippet}</p>
                </div>
              </Link>
            ))}
          </div>

          {next && (
            <p className="mt-4 text-right text-sm">
              <Link className="text-mint hover:underline" href={link({ pt: next })}>
                Older →
              </Link>
            </p>
          )}
        </>
      )}
    </main>
  );
}
