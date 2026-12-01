/**
 * Runs the real migration on an in-process Postgres, with a minimal stand-in
 * for Supabase's `auth` schema and roles, then checks security and money rules.
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${ALICE}'), ('${BOB}');
  `);
  await db.exec(readFileSync("supabase/migrations/20261201000000_bookings_and_payments.sql", "utf8"));
}, 60_000);

async function as(user: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.exec(`set role ${user ? "authenticated" : "anon"}`);
}

interface Input {
  id?: string | null;
  amount?: number;
  status?: string;
  received?: number;
  on?: string | null;
  expected?: number | null;
}

async function save(over: Input = {}) {
  const v = { id: null, amount: 10000, status: "tentative", received: 0, on: "2026-12-01", expected: null, ...over };
  const result = await db.query<{ id: string }>(
    "select public.save_booking($1,'Client','Shoot','2026-12-20',$2,$3,null,null,null,$4,$5,$6) as id",
    [v.id, v.amount, v.status, v.received, v.on, v.expected],
  );
  return result.rows[0].id;
}

const payments = async (id: string) =>
  (
    await db.query<{ amount: string }>(
      "select amount from public.payments where booking_id = $1 order by received_on, created_at",
      [id],
    )
  ).rows.map((r) => Number(r.amount));

const statusOf = async (id: string) =>
  (await db.query<{ status: string }>("select status from public.bookings where id = $1", [id])).rows[0]?.status;

describe("save_booking", () => {
  it("never changes status because of money, or money because of status", async () => {
    await as(ALICE);
    const id = await save({ received: 3000 });
    expect(await statusOf(id)).toBe("tentative");
    await save({ id, status: "confirmed", received: 3000 });
    expect(await statusOf(id)).toBe("confirmed");
    expect(await payments(id)).toEqual([3000]);
  });

  it("records the difference as a new payment", async () => {
    await as(ALICE);
    const id = await save({ received: 3000, on: "2026-11-01" });
    await save({ id, status: "confirmed", received: 10000, on: "2026-12-01" });
    expect(await payments(id)).toEqual([3000, 7000]);
  });

  it("trims the newest payments when the total is corrected down", async () => {
    await as(ALICE);
    const id = await save({ received: 3000, on: "2026-11-01" });
    await save({ id, received: 9000, on: "2026-12-01" });
    await save({ id, received: 2000 });
    expect(await payments(id)).toEqual([2000]);
    await save({ id, received: 0 });
    expect(await payments(id)).toEqual([]);
  });

  it("can lower the amount and the money received in one edit", async () => {
    await as(ALICE);
    const id = await save({ received: 10000 });
    await save({ id, amount: 8000, received: 8000 });
    expect(await payments(id)).toEqual([8000]);
  });

  it("keeps money on a cancelled booking", async () => {
    await as(ALICE);
    const id = await save({ received: 3000 });
    await save({ id, status: "cancelled", received: 3000 });
    expect(await payments(id)).toEqual([3000]);
  });

  it("rejects bad amounts and leaves nothing behind", async () => {
    await as(ALICE);
    const count = async () =>
      (await db.query<{ n: number }>("select count(*)::int as n from public.bookings")).rows[0].n;
    const before = await count();
    await expect(save({ received: 10001 })).rejects.toThrow(/exceed/);
    await expect(save({ received: -1 })).rejects.toThrow(/negative/);
    await expect(save({ amount: 0 })).rejects.toThrow();
    await expect(save({ received: 500, on: null })).rejects.toThrow(/date/);
    expect(await count()).toBe(before);
  });

  it("refuses to overwrite payments the form never saw", async () => {
    await as(ALICE);
    const id = await save({ received: 3000 });
    await expect(save({ id, received: 0, expected: 0 })).rejects.toThrow(/changed/);
    expect(await payments(id)).toEqual([3000]);
  });
});

describe("payment guards", () => {
  it("blocks overpayment through direct inserts", async () => {
    await as(ALICE);
    const id = await save({ received: 6000 });
    const insert = (amount: number) =>
      db.query("insert into public.payments (booking_id, amount, received_on) values ($1,$2,'2026-12-01')", [id, amount]);
    await expect(insert(4001)).rejects.toThrow(/exceed/);
    await insert(4000);
    await expect(db.query("update public.bookings set amount = 9000 where id = $1", [id])).rejects.toThrow(/less than/);
  });

  it("removes payments with their booking", async () => {
    await as(ALICE);
    const id = await save({ received: 1000 });
    await db.query("delete from public.bookings where id = $1", [id]);
    expect(await payments(id)).toEqual([]);
  });
});

describe("row level security", () => {
  it("hides one user's data from another and blocks writes to it", async () => {
    await as(ALICE);
    const id = await save({ received: 1000 });

    await as(BOB);
    expect((await db.query("select * from public.bookings")).rows).toEqual([]);
    expect((await db.query("select * from public.payments")).rows).toEqual([]);
    expect((await db.query("update public.bookings set title = 'x' where id = $1", [id])).affectedRows).toBe(0);
    expect((await db.query("delete from public.bookings where id = $1", [id])).affectedRows).toBe(0);
    await expect(save({ id })).rejects.toThrow(/not found/);
    await expect(
      db.query("insert into public.payments (booking_id, amount, received_on) values ($1, 1, '2026-12-01')", [id]),
    ).rejects.toThrow();
    // Claiming to be the owner is rejected too.
    await expect(
      db.query(
        "insert into public.bookings (user_id, client_name, title, shoot_date, amount) values ($1,'a','b','2026-12-01',1)",
        [ALICE],
      ),
    ).rejects.toThrow(/row-level security/);

    await as(ALICE);
    expect(await statusOf(id)).toBe("tentative");
  });

  it("gives signed-out visitors nothing", async () => {
    await as(null);
    await expect(db.query("select * from public.bookings")).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from public.payments")).rejects.toThrow(/permission denied/);
    await expect(save()).rejects.toThrow(/permission denied/);
  });
});
