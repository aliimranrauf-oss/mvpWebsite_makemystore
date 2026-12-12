"use server";

import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { sendMail } from "@/lib/gmail";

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

  let failed = false;
  try {
    await sendMail({ to, subject, text, threadId, inReplyTo, references });
  } catch (e) {
    console.error("Admin send email error:", e);
    failed = true;
  }
  if (failed) redirect(`${back}?err=send`);
  redirect("/admin/inbox?folder=sent&sent=1");
}
