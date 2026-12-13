// Minimal Gmail API client (no extra npm package needed).
// Reads and sends mail for info@makemystore.online using an OAuth refresh token.
//
// Env vars (Vercel -> Settings -> Environment Variables):
//   GOOGLE_CLIENT_ID
//   GOOGLE_CLIENT_SECRET
//   GOOGLE_REFRESH_TOKEN   (scope: https://www.googleapis.com/auth/gmail.modify)
//   GMAIL_FROM             optional. Default: CONTACT_EMAIL from lib/constants.ts
//
// Server-only: never import this from a "use client" component.

import { CONTACT_EMAIL, SITE_NAME } from "@/lib/constants";

const API = "https://gmail.googleapis.com/gmail/v1/users/me";

// ONLY mail to/from this address is ever shown in the admin. The Gmail account may receive
// mail for other websites too; those are filtered out here, on the server.
export const MAIL_ADDRESS = (process.env.GMAIL_ADDRESS || CONTACT_EMAIL).trim().toLowerCase();

// The admin only shows mail that arrived AFTER this moment, so your existing Gmail inbox is never exposed.
// Default = when this feature was set up (2026-12-13T10:14:42Z). Override in Vercel with MAIL_SINCE, e.g. 2026-12-20T09:00:00Z
const DEFAULT_SINCE_MS = 1797156882000;
export const MAIL_SINCE_MS: number = (() => {
  const v = (process.env.MAIL_SINCE || "").trim().replace(/^["'`]+|["'`]+$/g, "");
  const t = v ? Date.parse(v) : NaN;
  return Number.isNaN(t) ? DEFAULT_SINCE_MS : t;
})();

function scopeQuery(folder: "inbox" | "sent" | "all"): string {
  const a = MAIL_ADDRESS;
  const since = `after:${Math.floor(MAIL_SINCE_MS / 1000)}`;
  const incoming = `(to:${a} OR cc:${a} OR deliveredto:${a})`;
  if (folder === "inbox") return `in:inbox ${incoming} ${since}`;
  if (folder === "sent") return `in:sent from:${a} ${since}`;
  return `(${incoming} OR from:${a}) ${since}`;
}

/** True only if the message was sent from, or addressed to, MAIL_ADDRESS. */
function belongsToAddress(headers: { name: string; value: string }[] | undefined): boolean {
  const blob = ["From", "To", "Cc", "Delivered-To", "X-Original-To"]
    .map((n) => headers?.find((h) => h.name.toLowerCase() === n.toLowerCase())?.value || "")
    .join(" ")
    .toLowerCase();
  return blob.includes(MAIL_ADDRESS);
}

/** Read an env var, trimming spaces/newlines and stray quotes that often get pasted into Vercel. */
function env(name: string): string {
  return (process.env[name] || "").trim().replace(/^["'`]+|["'`]+$/g, "").trim();
}

export function gmailConfigured(): boolean {
  return !!(env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET") && env("GOOGLE_REFRESH_TOKEN"));
}

// ---------- auth ----------
let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && Date.now() < cached.exp - 60_000) return cached.token;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env("GOOGLE_CLIENT_ID"),
      client_secret: env("GOOGLE_CLIENT_SECRET"),
      refresh_token: env("GOOGLE_REFRESH_TOKEN"),
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`Google login failed: ${data.error_description || data.error || res.status}`);
  }
  cached = { token: data.access_token, exp: Date.now() + (data.expires_in || 3600) * 1000 };
  return cached.token;
}

async function gmail<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gmail API ${res.status}: ${data?.error?.message || "request failed"}`);
  return data as T;
}

// ---------- helpers ----------
const b64urlDecode = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
const b64urlEncode = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

type Part = {
  mimeType?: string;
  filename?: string;
  body?: { data?: string; attachmentId?: string; size?: number };
  parts?: Part[];
};

function findPart(part: Part, mime: string): string | null {
  if (part.mimeType === mime && part.body?.data && !part.filename) return b64urlDecode(part.body.data);
  for (const p of part.parts || []) {
    const r = findPart(p, mime);
    if (r) return r;
  }
  return null;
}

function attachmentNames(part: Part, out: string[] = []): string[] {
  if (part.filename) out.push(part.filename);
  for (const p of part.parts || []) attachmentNames(p, out);
  return out;
}

const header = (headers: { name: string; value: string }[] | undefined, name: string) =>
  headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";

/** Strip CR/LF so user input can never inject extra mail headers. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/** Pull the bare address out of: Ali <ali@x.com> */
export function extractEmail(from: string): string {
  const m = from.match(/<([^>]+)>/);
  return (m ? m[1] : from).trim();
}

// ---------- reading ----------
export type MailSummary = {
  id: string;
  threadId: string;
  from: string;
  to: string;
  subject: string;
  date: string;
  snippet: string;
  unread: boolean;
};

export async function listMail(opts: {
  folder: "inbox" | "sent" | "all";
  q?: string;
  pageToken?: string;
  max?: number;
}): Promise<{ items: MailSummary[]; nextPageToken?: string }> {
  // Strip brackets so a search term can never break out of the scope filter.
  const userQ = (opts.q || "").replace(/[(){}]/g, " ").trim();
  const q = `${scopeQuery(opts.folder)}${userQ ? ` (${userQ})` : ""}`;
  const params = new URLSearchParams({ maxResults: String(opts.max || 20), q });
  if (opts.pageToken) params.set("pageToken", opts.pageToken);

  const list = await gmail<{ messages?: { id: string }[]; nextPageToken?: string }>(`/messages?${params}`);
  const ids = (list.messages || []).map((m) => m.id);

  const items = await Promise.all(
    ids.map(async (id) => {
      const m = await gmail<any>(
        `/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date`
      );
      const h = m.payload?.headers;
      if (Number(m.internalDate) < MAIL_SINCE_MS) return null;
      return {
        id: m.id,
        threadId: m.threadId,
        from: header(h, "From"),
        to: header(h, "To"),
        subject: header(h, "Subject") || "(no subject)",
        date: header(h, "Date"),
        snippet: m.snippet || "",
        unread: (m.labelIds || []).includes("UNREAD"),
      } as MailSummary;
    })
  );
  return { items: items.filter((x): x is MailSummary => x !== null), nextPageToken: list.nextPageToken };
}

export type MailFull = MailSummary & {
  body: string;
  messageId: string;
  references: string;
  attachments: string[];
};

export async function getMail(id: string): Promise<MailFull> {
  const m = await gmail<any>(`/messages/${encodeURIComponent(id)}?format=full`);
  const h = m.payload?.headers;
  if (!belongsToAddress(h)) throw new Error("This email does not belong to the admin mailbox.");
  if (Number(m.internalDate) < MAIL_SINCE_MS) throw new Error("This email is older than the admin start date and is hidden.");
  const plain = findPart(m.payload, "text/plain");
  const html = plain ? null : findPart(m.payload, "text/html");
  return {
    id: m.id,
    threadId: m.threadId,
    from: header(h, "From"),
    to: header(h, "To"),
    subject: header(h, "Subject") || "(no subject)",
    date: header(h, "Date"),
    snippet: m.snippet || "",
    unread: (m.labelIds || []).includes("UNREAD"),
    body: plain ?? (html ? htmlToText(html) : m.snippet || ""),
    messageId: header(h, "Message-ID") || header(h, "Message-Id"),
    references: header(h, "References"),
    attachments: attachmentNames(m.payload),
  };
}

export async function markRead(id: string): Promise<void> {
  await getMail(id); // throws if the message is not part of the admin mailbox
  await gmail(`/messages/${encodeURIComponent(id)}/modify`, {
    method: "POST",
    body: JSON.stringify({ removeLabelIds: ["UNREAD"] }),
  });
}

// ---------- sending ----------
// Delivery goes through Resend (domain makemystore.online is already verified there, so SPF/DKIM/DMARC
// align and mail does not land in spam). Gmail-API sending is only a fallback when RESEND_API_KEY is missing.
// After a Resend send, a copy is stored in Gmail's Sent folder so the admin "Sent" tab and threads stay complete.
type SendOpts = {
  to: string;
  subject: string;
  text: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
};

function buildRaw(opts: SendOpts, from: string, extraHeaders: string[] = []): string {
  const subject = oneLine(opts.subject);
  // RFC 2047 encode the subject so Urdu/emoji/accents survive.
  const encSubject = /^[\x20-\x7e]*$/.test(subject)
    ? subject
    : `=?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`;

  const headers = [
    `From: ${oneLine(from)}`,
    `To: ${oneLine(opts.to)}`,
    `Subject: ${encSubject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    ...extraHeaders,
  ];
  if (opts.inReplyTo) {
    headers.push(`In-Reply-To: ${oneLine(opts.inReplyTo)}`);
    headers.push(`References: ${oneLine([opts.references, opts.inReplyTo].filter(Boolean).join(" "))}`);
  }

  const body = (Buffer.from(opts.text, "utf8").toString("base64").match(/.{1,76}/g) || []).join("\r\n");
  return b64urlEncode(Buffer.from(`${headers.join("\r\n")}\r\n\r\n${body}`, "utf8"));
}

async function sendViaResend(opts: SendOpts, from: string, apiKey: string): Promise<string> {
  const headers: Record<string, string> = {};
  if (opts.inReplyTo) {
    headers["In-Reply-To"] = oneLine(opts.inReplyTo);
    headers["References"] = oneLine([opts.references, opts.inReplyTo].filter(Boolean).join(" "));
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: oneLine(from),
      to: [oneLine(opts.to)],
      subject: oneLine(opts.subject),
      text: opts.text,
      reply_to: MAIL_ADDRESS, // customer replies come back to info@ (-> your Gmail)
      ...(Object.keys(headers).length ? { headers } : {}),
    }),
    cache: "no-store",
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${res.status}: ${d?.message || d?.error || "send failed"}`);
  return d.id || "";
}

export async function sendMail(opts: SendOpts): Promise<void> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();

  if (apiKey) {
    const from = (process.env.RESEND_FROM || "").trim() || `${SITE_NAME} <${MAIL_ADDRESS}>`;
    const id = await sendViaResend(opts, from, apiKey);

    // Best effort: keep a copy in Gmail "Sent" (insert only stores it, it does NOT send again).
    try {
      const raw = buildRaw(opts, `${SITE_NAME} <${MAIL_ADDRESS}>`, [
        `Date: ${new Date().toUTCString()}`,
        `Message-ID: <${id || Date.now()}@${MAIL_ADDRESS.split("@")[1] || "makemystore.online"}>`,
      ]);
      await gmail(`/messages/insert`, {
        method: "POST",
        body: JSON.stringify({ raw, labelIds: ["SENT"], ...(opts.threadId ? { threadId: opts.threadId } : {}) }),
      });
    } catch (e) {
      console.error("Sent mail was delivered but saving the Gmail Sent copy failed:", e);
    }
    return;
  }

  // Fallback: send through the Gmail API (may land in spam unless SPF/DKIM allow Gmail for your domain).
  const from = env("GMAIL_FROM") || `${SITE_NAME} <${CONTACT_EMAIL}>`;
  await gmail(`/messages/send`, {
    method: "POST",
    body: JSON.stringify({ raw: buildRaw(opts, from), ...(opts.threadId ? { threadId: opts.threadId } : {}) }),
  });
}

// ---------- diagnostics (used by /admin/diagnose; never returns secret values) ----------
export type DiagStep = { label: string; ok: boolean; detail: string };

function shape(name: string, startsWith: string, minLen: number): DiagStep[] {
  const raw = process.env[name] || "";
  const clean = env(name);
  const out: DiagStep[] = [];
  out.push({ label: `${name} is set`, ok: !!raw, detail: raw ? `length ${raw.length}` : "MISSING in this deployment (add it in Vercel and Redeploy)" });
  if (!raw) return out;
  const dirty = raw !== raw.trim() || /^["'`]|["'`]$/.test(raw.trim()) || /\s/.test(clean);
  out.push({
    label: `${name} has no stray spaces/quotes`,
    ok: !dirty,
    detail: dirty ? "Has spaces, line breaks or quotes. Re-paste it cleanly (the app strips edge ones, but inner spaces break it)." : "clean",
  });
  out.push({
    label: `${name} looks right`,
    ok: clean.startsWith(startsWith) && clean.length >= minLen,
    detail: `starts with "${startsWith}": ${clean.startsWith(startsWith) ? "yes" : "NO"}, length ${clean.length} (expected at least ${minLen})`,
  });
  return out;
}

export async function diagnose(): Promise<DiagStep[]> {
  const steps: DiagStep[] = [];
  steps.push({
    label: "Deployment",
    ok: true,
    detail: `env: ${process.env.VERCEL_ENV || "local"}, commit: ${(process.env.VERCEL_GIT_COMMIT_SHA || "n/a").slice(0, 7)}`,
  });
  steps.push({
    label: "Admin shows mail received since",
    ok: true,
    detail: `${new Date(MAIL_SINCE_MS).toISOString()} (older mail in your Gmail is hidden; change with MAIL_SINCE in Vercel)`,
  });
  steps.push({
    label: "Outgoing mail route",
    ok: !!(process.env.RESEND_API_KEY || "").trim(),
    detail: (process.env.RESEND_API_KEY || "").trim()
      ? "Resend (good: domain is verified there, mail should not go to spam)"
      : "RESEND_API_KEY missing: falling back to Gmail API, which can land in spam",
  });
  steps.push(...shape("GOOGLE_CLIENT_ID", "", 60));
  const id = env("GOOGLE_CLIENT_ID");
  steps.push({
    label: "GOOGLE_CLIENT_ID ends with .apps.googleusercontent.com",
    ok: id.endsWith(".apps.googleusercontent.com"),
    detail: id ? `ends with ...${id.slice(-32)}` : "empty",
  });
  steps.push(...shape("GOOGLE_CLIENT_SECRET", "GOCSPX-", 35));
  steps.push(...shape("GOOGLE_REFRESH_TOKEN", "1//", 60));

  if (!gmailConfigured()) return steps;

  // Token exchange
  let token = "";
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env("GOOGLE_CLIENT_ID"),
        client_secret: env("GOOGLE_CLIENT_SECRET"),
        refresh_token: env("GOOGLE_REFRESH_TOKEN"),
        grant_type: "refresh_token",
      }),
      cache: "no-store",
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.access_token) {
      token = d.access_token;
      steps.push({ label: "Google accepts ID + secret + refresh token", ok: true, detail: `scope: ${d.scope || "?"}` });
    } else {
      const hint =
        d.error === "invalid_client"
          ? "Client ID or secret is wrong (or from a different client). Re-copy both from Google Cloud -> Clients, using the copy icon."
          : d.error === "invalid_grant"
          ? "Refresh token is wrong, expired (app in Testing = 7 days) or was revoked. Make a new one in OAuth Playground using the CURRENT secret."
          : "";
      steps.push({ label: "Google accepts ID + secret + refresh token", ok: false, detail: `${d.error || res.status}: ${d.error_description || ""} ${hint}`.trim() });
    }
  } catch (e) {
    steps.push({ label: "Reach Google token server", ok: false, detail: e instanceof Error ? e.message : "network error" });
  }
  if (!token) return steps;

  // Gmail profile
  try {
    const r = await fetch(`${API}/profile`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
      steps.push({ label: "Gmail API works (Gmail API enabled, scope OK)", ok: true, detail: `connected mailbox: ${d.emailAddress}, ${d.messagesTotal} messages` });
      steps.push({
        label: "Connected mailbox vs shown address",
        ok: true,
        detail: `Login mailbox ${d.emailAddress}. Admin shows only mail to/from ${MAIL_ADDRESS}. Mail is sent as ${MAIL_ADDRESS} only if it is a verified "Send mail as" alias in that Gmail.`,
      });
    } else {
      steps.push({ label: "Gmail API works", ok: false, detail: `${r.status}: ${d?.error?.message || "failed"} (if "has not been used"/"disabled": enable Gmail API in Google Cloud)` });
    }
  } catch (e) {
    steps.push({ label: "Gmail API works", ok: false, detail: e instanceof Error ? e.message : "error" });
  }

  // Scoped inbox listing
  try {
    const r = await listMail({ folder: "inbox", max: 5 });
    steps.push({ label: `Inbox filter for ${MAIL_ADDRESS}`, ok: true, detail: `${r.items.length} recent email(s) found` });
  } catch (e) {
    steps.push({ label: "Inbox filter", ok: false, detail: e instanceof Error ? e.message : "error" });
  }
  return steps;
}
