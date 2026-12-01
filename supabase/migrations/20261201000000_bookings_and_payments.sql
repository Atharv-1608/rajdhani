-- Rajdhani: bookings and payments.
-- Run once in the Supabase dashboard (SQL Editor), or with `supabase db push`.
-- Payment status is never stored: it is derived from the payment records.

begin;

create type public.booking_status as enum ('confirmed', 'tentative', 'cancelled');

create table public.bookings (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_name   text not null check (char_length(btrim(client_name)) between 1 and 120),
  title         text not null check (char_length(btrim(title)) between 1 and 160),
  shoot_date    date not null,
  amount        numeric(12, 2) not null check (amount > 0),
  status        public.booking_status not null default 'tentative',
  contact_phone text check (char_length(contact_phone) <= 40),
  contact_email text check (char_length(contact_email) <= 254),
  notes         text check (char_length(notes) <= 4000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Lets payments reference the booking together with its owner.
  unique (id, user_id)
);

create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  booking_id  uuid not null,
  amount      numeric(12, 2) not null check (amount > 0),
  received_on date not null,
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now(),
  -- A payment can only belong to a booking owned by the same user.
  foreign key (booking_id, user_id) references public.bookings (id, user_id) on delete cascade
);

create index bookings_user_date_idx on public.bookings (user_id, shoot_date);
create index payments_booking_idx on public.payments (booking_id);
create index payments_user_date_idx on public.payments (user_id, received_on);

-- Keep updated_at current, and stop an amount dropping below what was received.
create function public.bookings_before_update() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  received numeric(12, 2);
begin
  select coalesce(sum(p.amount), 0) into received
    from public.payments p where p.booking_id = new.id;
  if new.amount < received then
    raise exception 'The shoot amount cannot be less than the money already received'
      using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger bookings_before_update
  before update on public.bookings
  for each row execute function public.bookings_before_update();

-- Reject overpayment. The booking row is locked so two devices cannot race.
create function public.payments_check_total() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  agreed numeric(12, 2);
  received numeric(12, 2);
begin
  select b.amount into agreed
    from public.bookings b where b.id = new.booking_id for update;
  if agreed is null then
    raise exception 'Booking not found' using errcode = 'P0001';
  end if;
  select coalesce(sum(p.amount), 0) into received
    from public.payments p where p.booking_id = new.booking_id and p.id <> new.id;
  if received + new.amount > agreed then
    raise exception 'Payments cannot exceed the shoot amount' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger payments_check_total
  before insert or update on public.payments
  for each row execute function public.payments_check_total();

-- Create or edit a booking and bring its payments to the amount received,
-- all in one transaction. Runs with the caller's rights, so RLS applies.
create function public.save_booking(
  p_id                uuid,
  p_client_name       text,
  p_title             text,
  p_shoot_date        date,
  p_amount            numeric,
  p_status            public.booking_status,
  p_contact_phone     text,
  p_contact_email     text,
  p_notes             text,
  p_received          numeric,
  p_received_on       date,
  p_expected_received numeric default null
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_current numeric(12, 2) := 0;
  v_excess numeric(12, 2);
  v_payment record;
begin
  if p_received is null or p_received < 0 then
    raise exception 'Amount received cannot be negative' using errcode = 'P0001';
  end if;
  if p_received > p_amount then
    raise exception 'Amount received cannot exceed the shoot amount' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.bookings
      (client_name, title, shoot_date, amount, status, contact_phone, contact_email, notes)
    values
      (p_client_name, p_title, p_shoot_date, p_amount, p_status, p_contact_phone, p_contact_email, p_notes)
    returning id into v_id;
  else
    perform 1 from public.bookings b where b.id = v_id for update;
    if not found then
      raise exception 'Booking not found' using errcode = 'P0001';
    end if;

    select coalesce(sum(p.amount), 0) into v_current
      from public.payments p where p.booking_id = v_id;

    -- Refuse to overwrite payments the form never saw (another tab or device).
    if p_expected_received is not null and p_expected_received <> v_current then
      raise exception 'Payments changed since you opened this booking. Reload and try again'
        using errcode = 'P0001';
    end if;

    -- A lower total is a correction: take it out of the newest records first.
    v_excess := v_current - p_received;
    for v_payment in
      select p.id, p.amount from public.payments p
       where p.booking_id = v_id
       order by p.received_on desc, p.created_at desc, p.id
    loop
      exit when v_excess <= 0;
      if v_payment.amount <= v_excess then
        delete from public.payments where id = v_payment.id;
      else
        update public.payments set amount = v_payment.amount - v_excess where id = v_payment.id;
      end if;
      v_excess := v_excess - v_payment.amount;
    end loop;
    v_current := least(v_current, p_received);

    update public.bookings set
      client_name = p_client_name,
      title = p_title,
      shoot_date = p_shoot_date,
      amount = p_amount,
      status = p_status,
      contact_phone = p_contact_phone,
      contact_email = p_contact_email,
      notes = p_notes
    where id = v_id;
  end if;

  if p_received > v_current then
    if p_received_on is null then
      raise exception 'Choose the date the money was received' using errcode = 'P0001';
    end if;
    insert into public.payments (booking_id, amount, received_on)
    values (v_id, p_received - v_current, p_received_on);
  end if;

  return v_id;
end;
$$;

-- Row Level Security: each signed-in user sees and changes only their own rows.
alter table public.bookings enable row level security;
alter table public.payments enable row level security;

create policy "Own bookings" on public.bookings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Own payments" on public.payments
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Signed-out visitors get nothing at all.
revoke all on public.bookings, public.payments from anon, authenticated;
grant select, insert, update, delete on public.bookings, public.payments to authenticated;

revoke all on function public.save_booking(
  uuid, text, text, date, numeric, public.booking_status, text, text, text, numeric, date, numeric
) from public, anon;
grant execute on function public.save_booking(
  uuid, text, text, date, numeric, public.booking_status, text, text, text, numeric, date, numeric
) to authenticated;

commit;
