import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { gmailConfigured } from "@/lib/gmail";
import { sendEmailAction } from "../inbox/actions";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Compose - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function ComposePage({
  searchParams,
}: {
  searchParams: { to?: string; subject?: string; err?: string; detail?: string };
}) {
  if (!isAdmin()) redirect("/admin/login");

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <AdminNav active="compose" />
      <h1 className="font-display text-xl font-semibold text-ink">New email</h1>

      {!gmailConfigured() && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Gmail is not connected yet. See GMAIL-SETUP.md.
        </p>
      )}
      {searchParams.err === "invalid" && <p className="mt-3 text-sm text-red-600">Fill in a valid recipient, subject and message.</p>}
      {searchParams.err === "send" && <p className="mt-3 text-sm text-red-600">Sending failed: {searchParams.detail || "unknown error. Check Vercel logs."}</p>}

      <form action={sendEmailAction} className="mt-4 space-y-3">
        <input name="to" type="email" required defaultValue={searchParams.to || ""} placeholder="To (customer@example.com)" className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-mint" />
        <input name="subject" required defaultValue={searchParams.subject || ""} placeholder="Subject" className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-mint" />
        <textarea name="text" required rows={10} placeholder="Write your message…" className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-mint" />
        <button className="rounded-full bg-mint px-6 py-2.5 text-sm font-semibold text-white">Send</button>
      </form>
    </main>
  );
}
