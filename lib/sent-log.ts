// Record of emails sent from the /admin page (only those). Stored in Supabase table admin_sent_emails.
// Server-only: uses the service-role client.
import { getSupabaseServerClient } from "@/lib/supabase-server";

export type SentRow = {
  id: string;
  to_email: string;
  subject: string;
  body: string;
  thread_id: string | null;
  in_reply_to: string | null;
  created_at: string;
};

export const SENT_PAGE_SIZE = 20;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function logSent(row: {
  to_email: string;
  subject: string;
  body: string;
  thread_id?: string;
  in_reply_to?: string;
}): Promise<void> {
  const { error } = await getSupabaseServerClient().from("admin_sent_emails").insert({
    to_email: row.to_email,
    subject: row.subject,
    body: row.body,
    thread_id: row.thread_id || null,
    in_reply_to: row.in_reply_to || null,
  });
  if (error) throw new Error(error.message);
}

export async function listSent(opts: { q?: string; page?: number }): Promise<{ items: SentRow[]; hasMore: boolean }> {
  const page = Math.max(0, opts.page || 0);
  const from = page * SENT_PAGE_SIZE;
  let query = getSupabaseServerClient()
    .from("admin_sent_emails")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, from + SENT_PAGE_SIZE); // one extra row tells us if there is a next page

  // Strip characters that have meaning inside a PostgREST filter so a search can't alter the query.
  const q = (opts.q || "").replace(/[,()%*"'\\]/g, " ").trim();
  if (q) query = query.or(`to_email.ilike.%${q}%,subject.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data || []) as SentRow[];
  return { items: rows.slice(0, SENT_PAGE_SIZE), hasMore: rows.length > SENT_PAGE_SIZE };
}

export async function getSent(id: string): Promise<SentRow | null> {
  if (!UUID_RE.test(id)) return null;
  const { data, error } = await getSupabaseServerClient().from("admin_sent_emails").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as SentRow) || null;
}

export async function deleteSent(id: string): Promise<void> {
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const { error } = await getSupabaseServerClient().from("admin_sent_emails").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function sentLogReady(): Promise<{ ok: boolean; detail: string }> {
  // A real select (not a HEAD request): HEAD requests can hide "table not found" errors.
  const { data, error } = await getSupabaseServerClient().from("admin_sent_emails").select("id").limit(1);
  if (error) {
    return {
      ok: false,
      detail: `${error.message || "table not reachable"}. Run supabase/admin-sent-emails.sql in the Supabase SQL Editor of THIS project (the one SUPABASE_URL points to).`,
    };
  }
  return { ok: true, detail: `table found${data && data.length ? ", has records" : ", empty"}` };
}
