# Gmail inbox + compose for /admin (free)

New pages: /admin/inbox, /admin/inbox/[id], /admin/compose.
They read and send mail through the Gmail API for info@makemystore.online.
No MX / DNS change. Resend keeps sending lead alerts and auto-replies as before.

## 1. Google Cloud project
1. Open https://console.cloud.google.com and sign in with the Gmail account that owns info@makemystore.online.
2. Create a project (name: makemystore-admin).
3. APIs & Services -> Library -> search "Gmail API" -> Enable.

## 2. OAuth consent screen
1. APIs & Services -> OAuth consent screen.
2. User type: Internal if info@ is Google Workspace (best: no warnings, tokens never expire).
   Otherwise External.
3. Fill app name, support email, developer email. Save.
4. External only: Audience/Publishing status -> "Publish app" (In production).
   If you leave it on "Testing" the refresh token dies after 7 days.

## 3. OAuth client
1. APIs & Services -> Credentials -> Create credentials -> OAuth client ID.
2. Application type: Web application.
3. Authorized redirect URIs -> add: https://developers.google.com/oauthplayground
4. Create. Copy the Client ID and Client secret.

## 4. Get the refresh token
1. Open https://developers.google.com/oauthplayground
2. Gear icon (top right) -> tick "Use your own OAuth credentials" -> paste Client ID and Client secret.
3. Step 1: in the box "Input your own scopes" paste:
   https://www.googleapis.com/auth/gmail.modify
   then Authorize APIs. Log in as info@ and allow.
   (External app: "Google hasn't verified this app" -> Advanced -> Go to app. This is normal for your own app.)
4. Step 2: Exchange authorization code for tokens. Copy the "Refresh token".

## 5. Vercel env vars
Project -> Settings -> Environment Variables (Production + Preview):
  GOOGLE_CLIENT_ID
  GOOGLE_CLIENT_SECRET
  GOOGLE_REFRESH_TOKEN
Optional: GMAIL_FROM = MakeMyStore <info@makemystore.online>
Redeploy.

## 6. If info@ is only an alias of a free Gmail
Gmail -> Settings -> Accounts -> "Send mail as" must contain info@makemystore.online
(and be verified), otherwise Gmail sends from your main address.

## Security notes
- The admin only shows mail received AFTER the setup time (MAIL_SINCE, default: when this was added). Your older Gmail messages are hidden, both in lists and when opened by link.
- The admin inbox is limited to info@makemystore.online (GMAIL_ADDRESS). Mail for your other websites in the same Gmail is never listed or opened here (filtered on the server).
- Anyone with ADMIN_PASSWORD can read your mail. Use a long unique password.
- Incoming mail is shown as plain text only (never rendered as HTML).
- Attachments are listed but not downloadable here: use the "open in Gmail" link.

## Outgoing mail route
Mail sent from /admin goes out through Resend (RESEND_API_KEY, same key the lead emails use), because
makemystore.online is verified there (SPF/DKIM/DMARC align). A copy is saved into Gmail "Sent".
Customer replies go to info@ (Cloudflare Email Routing -> your Gmail) and appear in the admin Inbox.
Without RESEND_API_KEY the app falls back to sending via the Gmail API, which can land in spam.

## Sent list (admin-sent emails only)
Run supabase/admin-sent-emails.sql once in Supabase -> SQL Editor. Every email sent from /admin is recorded there
and shown in the Sent tab. Nothing else from your Gmail "Sent" folder is shown or touched.
