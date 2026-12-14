"use server";

import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { sendMail, trashMail } from "@/lib/gmail";
import { deleteSent, logSent } from "@/lib/sent-log";

const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export async function sendEmailAction(formData: FormData) {
  if (!isAdmin()) redirect("/admin/login");

  const to = String(formData.get("to") || "").trim();
  const subject = String(formData.get("subject") || "").trim().slice(0, 300);
  const text = String(formData.get("text") || "").slice(0, 20000);
  const threadId = String(formData.get("threadId") || "") || undefined;
  const inReplyTo = String(formData.get("inReplyTo") || "") || undefined;
  const references = String(formData.get("references") || "") || undefined;
  const back = threadId ? `/admin/inbox/${String(formData.get("replyToId") || "")}` : "/admin/compose";

  if (!EMAIL_RE.test(to) || !subject || !text.trim()) {
    redirect(`${back}?err=invalid`);
  }

  let failed: string | null = null;
  let copyWarn = "";
  try {
    await sendMail({ to, subject, text, threadId, inReplyTo, references });
    try {
      await logSent({ to_email: to, subject, body: text, thread_id: threadId, in_reply_to: inReplyTo });
    } catch (e) {
      console.error("Email delivered but could not be recorded in admin_sent_emails:", e);
      copyWarn = `&warn=${encodeURIComponent((e instanceof Error ? e.message : "unknown").slice(0, 300))}`;
    }
  } catch (e) {
    console.error("Admin send email error:", e);
    failed = e instanceof Error ? e.message : "Unknown error";
  }
  // The message comes from Google (no secrets in it); only the logged-in admin ever sees it.
  if (failed) redirect(`${back}?err=send&detail=${encodeURIComponent(failed.slice(0, 300))}`);
  redirect(`/admin/inbox?folder=sent&sent=1${copyWarn}`);
}

// ---------- delete ----------
const GMAIL_ID_RE = /^[0-9a-f]{8,32}$/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only allow redirecting back to an /admin/... path on this site. */
function safeReturn(v: string, fallback: string): string {
  return /^\/admin\/[A-Za-z0-9\/_\-.?=&%+@]*$/.test(v) && !v.includes("//") ? v : fallback;
}

function withFlash(path: string, key: "deleted" | "delerr", value: string): string {
  const u = new URL(path, "http://local");
  for (const k of ["deleted", "delerr", "sent", "warn"]) u.searchParams.delete(k);
  u.searchParams.set(key, value);
  return u.pathname + u.search;
}

/** Inbox email -> moved to Gmail Trash (can be restored from Gmail within 30 days). */
export async function deleteInboxEmailAction(formData: FormData) {
  if (!isAdmin()) redirect("/admin/login");
  const id = String(formData.get("id") || "");
  const back = safeReturn(String(formData.get("returnTo") || ""), "/admin/inbox");
  if (!GMAIL_ID_RE.test(id)) redirect(back);

  let err = "";
  try {
    await trashMail(id);
  } catch (e) {
    console.error("Admin delete (trash) error:", e);
    err = e instanceof Error ? e.message : "Unknown error";
  }
  redirect(err ? withFlash(back, "delerr", err.slice(0, 200)) : withFlash(back, "deleted", "1"));
}

/** Sent email -> removed from the admin Sent list (the delivered email itself cannot be recalled). */
export async function deleteSentAction(formData: FormData) {
  if (!isAdmin()) redirect("/admin/login");
  const id = String(formData.get("id") || "");
  const back = safeReturn(String(formData.get("returnTo") || ""), "/admin/inbox?folder=sent");
  if (!UUID_RE.test(id)) redirect(back);

  let err = "";
  try {
    await deleteSent(id);
  } catch (e) {
    console.error("Admin delete (sent) error:", e);
    err = e instanceof Error ? e.message : "Unknown error";
  }
  redirect(err ? withFlash(back, "delerr", err.slice(0, 200)) : withFlash(back, "deleted", "1"));
}
