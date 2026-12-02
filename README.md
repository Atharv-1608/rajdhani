# Rajdhani

Bookings, payments and earnings for a shoot-based business. Next.js, TypeScript, Tailwind CSS and Supabase.

## Set up

### 1. Environment

Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key.

### 2. Database

In the Supabase dashboard, open **SQL Editor**, paste all of
[`supabase/migrations/20261201000000_bookings_and_payments.sql`](supabase/migrations/20261201000000_bookings_and_payments.sql)
and press **Run**. Run it once. It creates the tables, security policies and the save function.

### 3. Authentication

In **Authentication > URL Configuration**:

- Site URL: `http://localhost:3000` (your domain once deployed)
- Redirect URLs: `http://localhost:3000/auth/callback**` (and the same for your domain)

Sign-up confirmation and password-reset emails use these.

Supabase's built-in email sender is for testing only: it is tightly rate limited and delivers
only to members of your Supabase organisation. For anyone else, add your own SMTP provider under
**Authentication > Emails**. Email links must be opened in the browser that requested them.

Sign-up is open to anyone who can reach the site. Each account sees only its own data. To keep the
site private, turn off new sign-ups in **Authentication** once your accounts exist.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Needs Node 20.19 or newer, or 22.12 or newer.

## Checks

```bash
npm test           # money rules, validation, and the database security rules
npm run lint
npm run typecheck
npm run build
```

## Deploy

Import the repository into Vercel and add the variables from `.env.example`. Set
`NEXT_PUBLIC_SITE_URL` to your domain and add that domain to Supabase's redirect URLs.

## Invoice maker

`/invoices` builds an invoice beside a live A4 preview and downloads it as a PDF. It runs entirely in
the browser: nothing about an invoice is sent to the server or saved anywhere, and a refresh starts
a new one. It uses the `jspdf` library and a small bundled font (`public/fonts`, Inter under the SIL
Open Font License) so the rupee sign prints correctly.

## Photo and font

The house photograph is `public/images/goldie-bhai.webp` (720 x 960). Its description, and the square
crop used for link previews, live in `src/components/brand/dog-photo.ts`. Font: General Sans,
from Fontshare.

How it fits together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
