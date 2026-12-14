import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { gmailConfigured, listMail, type MailSummary } from "@/lib/gmail";
import { listSent, type SentRow } from "@/lib/sent-log";
import AdminNav from "@/components/admin/AdminNav";
import DeleteButton from "@/components/admin/DeleteButton";
import { deleteInboxEmailAction, deleteSentAction } from "./actions";

export const metadata: Metadata = { title: "Inbox - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const fmt = (d?: string) => {
  if (!d) return "-";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: { folder?: string; q?: string; pt?: string; p?: string; sent?: string; warn?: string; deleted?: string; delerr?: string };
}) {
  if (!isAdmin()) redirect("/admin/login");

  const folder: "inbox" | "sent" = searchParams.folder === "sent" ? "sent" : "inbox";
  const q = (searchParams.q || "").trim();
  const page = Math.max(0, parseInt(searchParams.p || "0", 10) || 0);

  let inbox: MailSummary[] = [];
  let nextToken: string | undefined;
  let sent: SentRow[] = [];
  let sentMore = false;
  let error: string | null = null;

  try {
    if (folder === "inbox") {
      if (gmailConfigured()) {
        const r = await listMail({ folder: "inbox", q, pageToken: searchParams.pt });
        inbox = r.items;
        nextToken = r.nextPageToken;
      }
    } else {
      const r = await listSent({ q, page });
      sent = r.items;
      sentMore = r.hasMore;
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not load mail.";
  }

  const listUrl =
    `/admin/inbox?folder=${folder}` +
    (q ? `&q=${encodeURIComponent(q)}` : "") +
    (searchParams.pt ? `&pt=${encodeURIComponent(searchParams.pt)}` : "") +
    (page ? `&p=${page}` : "");

  const tab = (key: "inbox" | "sent", label: string) => (
    <Link
      href={`/admin/inbox?folder=${key}`}
      className={`rounded-full border px-4 py-2 font-medium ${
        folder === key ? "border-mint bg-mint/10 text-mint" : "border-border text-muted hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <AdminNav active="inbox" />

      {folder === "inbox" && !gmailConfigured() && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Gmail is not connected yet. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN in Vercel
          (Settings → Environment Variables), then redeploy. See GMAIL-SETUP.md.
        </p>
      )}
      {searchParams.sent && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Email sent.</p>
      )}
      {searchParams.warn && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          The email was delivered, but it could not be recorded in the Sent list: {searchParams.warn}. Run
          supabase/admin-sent-emails.sql once in Supabase (SQL Editor).
        </p>
      )}
      {searchParams.deleted && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {folder === "sent" ? "Removed from the Sent list." : "Email deleted (moved to Gmail Trash, restorable for 30 days)."}
        </p>
      )}
      {searchParams.delerr && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not delete: {searchParams.delerr}</p>
      )}
      {error && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2 text-sm">
          {tab("inbox", "Inbox")}
          {tab("sent", "Sent")}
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

      {folder === "inbox" && gmailConfigured() && (
        <>
          <div className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {inbox.length === 0 && !error && <p className="p-6 text-sm text-muted">No emails found.</p>}
            {inbox.map((m) => (
              <div key={m.id} className="flex items-start hover:bg-mint/5">
                <Link href={`/admin/inbox/${m.id}`} className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3">
                  <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${m.unread ? "bg-mint" : "bg-transparent"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={`truncate text-sm ${m.unread ? "font-semibold text-ink" : "text-ink"}`}>{m.from}</p>
                      <p className="shrink-0 text-xs text-muted">{fmt(m.date)}</p>
                    </div>
                    <p className={`truncate text-sm ${m.unread ? "font-medium text-ink" : "text-ink"}`}>{m.subject}</p>
                    <p className="truncate text-xs text-muted">{m.snippet}</p>
                  </div>
                </Link>
                <div className="shrink-0 py-3 pr-4">
                  <DeleteButton
                    action={deleteInboxEmailAction}
                    id={m.id}
                    returnTo={listUrl}
                    confirmText="Delete this email? It will be moved to the Gmail Trash (restorable for 30 days)."
                  />
                </div>
              </div>
            ))}
          </div>
          {nextToken && (
            <p className="mt-4 text-right text-sm">
              <Link className="text-mint hover:underline" href={`/admin/inbox?folder=inbox${q ? `&q=${encodeURIComponent(q)}` : ""}&pt=${encodeURIComponent(nextToken)}`}>
                Older →
              </Link>
            </p>
          )}
        </>
      )}

      {folder === "sent" && (
        <>
          <p className="mt-3 text-xs text-muted">Only emails sent from this admin page are listed here.</p>
          <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {sent.length === 0 && !error && <p className="p-6 text-sm text-muted">No sent emails yet.</p>}
            {sent.map((m) => (
              <div key={m.id} className="flex items-start hover:bg-mint/5">
                <Link href={`/admin/sent/${m.id}`} className="block min-w-0 flex-1 px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-sm text-ink">To: {m.to_email}</p>
                    <p className="shrink-0 text-xs text-muted">{fmt(m.created_at)}</p>
                  </div>
                  <p className="truncate text-sm font-medium text-ink">{m.subject}</p>
                  <p className="truncate text-xs text-muted">{m.body}</p>
                </Link>
                <div className="shrink-0 py-3 pr-4">
                  <DeleteButton
                    action={deleteSentAction}
                    id={m.id}
                    returnTo={listUrl}
                    confirmText="Remove this email from the Sent list? (The email already delivered to the customer cannot be recalled.)"
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between text-sm">
            {page > 0 ? (
              <Link className="text-mint hover:underline" href={`/admin/inbox?folder=sent${q ? `&q=${encodeURIComponent(q)}` : ""}&p=${page - 1}`}>← Newer</Link>
            ) : <span />}
            {sentMore && (
              <Link className="text-mint hover:underline" href={`/admin/inbox?folder=sent${q ? `&q=${encodeURIComponent(q)}` : ""}&p=${page + 1}`}>Older →</Link>
            )}
          </div>
        </>
      )}
    </main>
  );
}
