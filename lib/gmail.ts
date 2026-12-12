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

function scopeQuery(folder: "inbox" | "sent" | "all"): string {
  const a = MAIL_ADDRESS;
  const incoming = `(to:${a} OR cc:${a} OR deliveredto:${a})`;
  if (folder === "inbox") return `in:inbox ${incoming}`;
  if (folder === "sent") return `in:sent from:${a}`;
  return `(${incoming} OR from:${a})`;
}

/** True only if the message was sent from, or addressed to, MAIL_ADDRESS. */
function belongsToAddress(headers: { name: string; value: string }[] | undefined): boolean {
  const blob = ["From", "To", "Cc", "Delivered-To", "X-Original-To"]
    .map((n) => headers?.find((h) => h.name.toLowerCase() === n.toLowerCase())?.value || "")
    .join(" ")
    .toLowerCase();
  return blob.includes(MAIL_ADDRESS);
}

export function gmailConfigured(): boolean {
  return !!(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN
  );
}

// ---------- auth ----------
let cached: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && Date.now() < cached.exp - 60_000) return cached.token;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN || "",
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
  return { items, nextPageToken: list.nextPageToken };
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
export async function sendMail(opts: {
  to: string;
  subject: string;
  text: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}): Promise<void> {
  const from = process.env.GMAIL_FROM || `${SITE_NAME} <${CONTACT_EMAIL}>`;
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
  ];
  if (opts.inReplyTo) {
    headers.push(`In-Reply-To: ${oneLine(opts.inReplyTo)}`);
    headers.push(`References: ${oneLine([opts.references, opts.inReplyTo].filter(Boolean).join(" "))}`);
  }

  const body = (Buffer.from(opts.text, "utf8").toString("base64").match(/.{1,76}/g) || []).join("\r\n");
  const raw = b64urlEncode(Buffer.from(`${headers.join("\r\n")}\r\n\r\n${body}`, "utf8"));

  await gmail(`/messages/send`, {
    method: "POST",
    body: JSON.stringify({ raw, ...(opts.threadId ? { threadId: opts.threadId } : {}) }),
  });
}
