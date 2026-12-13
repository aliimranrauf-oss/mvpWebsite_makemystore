-- Run this ONCE in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Stores a record of every email sent from the /admin page (and only those).

create table if not exists public.admin_sent_emails (
  id uuid not null default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  body text not null,
  thread_id text null,
  in_reply_to text null,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint admin_sent_emails_pkey primary key (id)
);

create index if not exists admin_sent_emails_created_at_idx
  on public.admin_sent_emails using btree (created_at desc);

-- Row Level Security ON with no policies = the public/anon key can never read this table.
-- The admin page uses the server-side service role key, which bypasses RLS.
alter table public.admin_sent_emails enable row level security;

-- Make the API see the new table right away (fixes "Could not find the table ... in the schema cache").
notify pgrst, 'reload schema';
