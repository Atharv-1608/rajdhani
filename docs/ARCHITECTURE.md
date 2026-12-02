# Rajdhani: architecture

```text
Browser
   |
Next.js (App Router)
  proxy.ts            refreshes the session, guards private routes
  Server Components   read data
  Server Actions      validate (Zod) and write
  /auth/callback      receives email links
   |
Supabase
  Auth                email and password
  Postgres            Row Level Security, constraints, triggers
```

All Supabase calls happen on the server, as the signed-in user, with the publishable key.

## Folders

| Folder | Holds |
|---|---|
| `src/app` | Public pages, `(auth)` pages, `(app)` private pages, `actions` |
| `src/components` | Interface pieces, grouped by area |
| `src/lib/calculations` | Every money rule, as pure functions |
| `src/lib/data` | Session and booking reads |
| `src/lib/validations` | Zod schemas |
| `supabase/migrations` | Database schema |
| `tests` | Money rules, validation, and the migration on an in-process Postgres |

## Data

| Table | Columns |
|---|---|
| `bookings` | client_name, title, shoot_date, amount, status, contact_phone, contact_email, notes |
| `payments` | booking_id, amount, received_on, note |

Both carry `user_id`. A composite foreign key stops a payment pointing at another user's booking.

- **Payment status is derived** from the payment records, so it cannot disagree with them.
- **The booking form** saves through `save_booking()`, which updates the booking and its payments in
  one transaction. A higher "received" adds a payment. A lower one removes money from the newest
  records, after the person confirms. It refuses to run if payments changed since the form opened.
- **Triggers** block overpayment and block lowering an amount below what was received.
- **Deleting a booking** deletes its payments.

## Money rules

| Figure | Definition |
|---|---|
| Confirmed earnings | Full amount of confirmed bookings |
| Received | All payment records, any status |
| Pending | Unpaid balance of confirmed bookings, all months |
| Cancellation income | Money kept on cancelled bookings (also part of received) |
| Monthly earnings | Confirmed amounts, by shoot month |
| Monthly collections | Payments, by date received |

Status and payment never change one another. Money is integer paise in code and `numeric` in the database.
"Today" is the date in India.

## Invoice maker

A client-only feature at `/invoices`. There is no table, API or storage for it.

| Part | Where |
|---|---|
| Arithmetic (tax, discount, totals) | `src/lib/invoice/calc.ts` |
| Page layout, in millimetres | `src/lib/invoice/layout.ts` |
| PDF output and font loading | `src/lib/invoice/pdf.ts` |
| Screens | `src/components/invoice` |

The layout step wraps the text and places every line on A4 pages. The on-screen preview and the PDF
both draw from that one result, in the same embedded font, so they match and page breaks agree.

## Decisions worth knowing

- **Cache Components is off.** All private pages are per request, and its habit of keeping old pages
  alive would leave filled forms and open dialogs behind.
- **Totals are computed in the app** from all of a user's bookings (loaded in pages of 1,000). If one
  account reaches many thousands of bookings, move the totals into database views.

## Design

Quiet and editorial, informed by dusk.bot: General Sans at medium weight with tight headings,
pill buttons, hairline dividers in place of shadows, and one photograph as the personal detail.

| Token | Value | Use |
|---|---|---|
| paper / wash | `#ffffff` / `#f8f8f6` | Backgrounds |
| ink / ink-3 | `#171717` / `#6b6b6b` | Text |
| line | `#e8e8e6` | Borders |
| accent | `#9a5b1f` | Primary actions, links, money to collect |
| success, warning, danger | muted green, amber, red | Status only |

Statuses always carry a text label; tentative also uses a dashed outline.
