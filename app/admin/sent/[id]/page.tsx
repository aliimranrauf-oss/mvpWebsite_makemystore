import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getSent, type SentRow } from "@/lib/sent-log";
import AdminNav from "@/components/admin/AdminNav";
import DeleteButton from "@/components/admin/DeleteButton";
import { deleteSentAction } from "../../inbox/actions";

export const metadata: Metadata = { title: "Sent email - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SentMailPage({ params }: { params: { id: string } }) {
  if (!isAdmin()) redirect("/admin/login");

  let mail: SentRow | null = null;
  let error: string | null = null;
  try {
    mail = await getSent(params.id);
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not load this email.";
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <AdminNav active="inbox" />
      <div className="flex items-center justify-between gap-3">
        <Link href="/admin/inbox?folder=sent" className="text-sm text-mint hover:underline">← Back to Sent</Link>
        {mail && (
          <DeleteButton
            action={deleteSentAction}
            id={mail.id}
            returnTo="/admin/inbox?folder=sent"
            confirmText="Remove this email from the Sent list? (The email already delivered to the customer cannot be recalled.)"
          />
        )}
      </div>

      {error && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!error && !mail && <p className="mt-4 text-sm text-muted">Email not found.</p>}

      {mail && (
        <>
          <h1 className="mt-4 font-display text-xl font-semibold text-ink">{mail.subject}</h1>
          <div className="mt-2 text-sm text-muted">
            <p>To: <span className="text-ink">{mail.to_email}</span></p>
            <p>{new Date(mail.created_at).toLocaleString("en-GB")}</p>
          </div>
          <pre className="mt-4 whitespace-pre-wrap break-words rounded-xl border border-border bg-surface p-4 font-sans text-sm text-ink">
            {mail.body}
          </pre>
          <Link
            href={`/admin/compose?to=${encodeURIComponent(mail.to_email)}&subject=${encodeURIComponent(/^re:/i.test(mail.subject) ? mail.subject : `Re: ${mail.subject}`)}`}
            className="mt-4 inline-block rounded-full border border-border px-5 py-2.5 text-sm font-medium text-ink hover:border-mint/60"
          >
            Write another email to this person
          </Link>
        </>
      )}
    </main>
  );
}
