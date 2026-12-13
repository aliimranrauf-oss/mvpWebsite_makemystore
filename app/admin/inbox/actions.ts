"use server";

import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { sendMail } from "@/lib/gmail";
import { logSent } from "@/lib/sent-log";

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
