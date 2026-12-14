import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { MAIL_ADDRESS, extractEmail, getMail, gmailConfigured, markRead, type MailFull } from "@/lib/gmail";
import { deleteInboxEmailAction, sendEmailAction } from "../actions";
import DeleteButton from "@/components/admin/DeleteButton";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Email - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { err?: string; detail?: string };
}) {
  if (!isAdmin()) redirect("/admin/login");
  if (!gmailConfigured()) redirect("/admin/inbox");

  let mail: MailFull | null = null;
  let error: string | null = null;
  try {
    mail = await getMail(params.id);
    if (mail.unread) await markRead(mail.id).catch(() => {});
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not load this email.";
  }

  // If this is one of our own sent mails, reply to the recipient, not to ourselves.
  const own = MAIL_ADDRESS;
  const fromAddr = mail ? extractEmail(mail.from) : "";
  const replyTo = mail ? (fromAddr && fromAddr.toLowerCase() === own ? extractEmail(mail.to.split(",")[0]) : fromAddr) : "";
  const subject = mail ? (/^re:/i.test(mail.subject) ? mail.subject : `Re: ${mail.subject}`) : "";

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <AdminNav active="inbox" />
      <div className="flex items-center justify-between gap-3">
        <Link href="/admin/inbox" className="text-sm text-mint hover:underline">← Back to inbox</Link>
        {mail && (
          <DeleteButton
            action={deleteInboxEmailAction}
            id={mail.id}
            returnTo="/admin/inbox"
            confirmText="Delete this email? It will be moved to the Gmail Trash (restorable for 30 days)."
          />
        )}
      </div>

      {error && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {mail && (
        <>
          <h1 className="mt-4 font-display text-xl font-semibold text-ink">{mail.subject}</h1>
          <div className="mt-2 text-sm text-muted">
            <p>From: <span className="text-ink">{mail.from}</span></p>
            <p>To: {mail.to}</p>
            <p>{mail.date}</p>
          </div>

          {/* Plain text only: incoming HTML is never rendered, so a malicious email cannot run code in the admin. */}
          <pre className="mt-4 whitespace-pre-wrap break-words rounded-xl border border-border bg-surface p-4 font-sans text-sm text-ink">
            {mail.body}
          </pre>

          {mail.attachments.length > 0 && (
            <p className="mt-3 text-sm text-muted">
              Attachments: {mail.attachments.join(", ")} (
              <a className="text-mint hover:underline" target="_blank" rel="noopener noreferrer" href={`https://mail.google.com/mail/u/0/#all/${mail.id}`}>
                open in Gmail
              </a>
              )
            </p>
          )}

          <h2 className="mt-8 text-sm font-semibold text-ink">Reply</h2>
          {searchParams.err === "invalid" && <p className="mt-2 text-sm text-red-600">Fill in the recipient, subject and message.</p>}
          {searchParams.err === "send" && <p className="mt-2 text-sm text-red-600">Sending failed: {searchParams.detail || "unknown error. Check Vercel logs."}</p>}
          <form action={sendEmailAction} className="mt-2 space-y-3">
            <input type="hidden" name="replyToId" value={mail.id} />
            <input type="hidden" name="threadId" value={mail.threadId} />
            <input type="hidden" name="inReplyTo" value={mail.messageId} />
            <input type="hidden" name="references" value={mail.references} />
            <input name="to" defaultValue={replyTo} required className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-mint" />
            <input name="subject" defaultValue={subject} required className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-mint" />
            <textarea name="text" required rows={8} placeholder="Write your reply…" className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-mint" />
            <button className="rounded-full bg-mint px-6 py-2.5 text-sm font-semibold text-white">Send reply</button>
          </form>
        </>
      )}
    </main>
  );
}
