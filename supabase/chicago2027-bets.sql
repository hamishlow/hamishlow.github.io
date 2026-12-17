-- =========================================================
-- Chicago 2027 Stumble Bookies
-- Run once in Supabase > SQL Editor for the Chicago2027 project.
-- All objects are prefixed chicago_ so they do not touch the
-- Greenwich Grind tables.
-- =========================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.chicago_markets (
  id          text primary key,
  title       text not null,
  details     text not null,
  option_a    text not null,
  option_b    text not null,
  closes_at   timestamptz,
  is_open     boolean not null default false,
  result      text check (result in ('a', 'b', 'void')),
  sort        integer not null default 0
);

create table if not exists public.chicago_players (
  name        text primary key,
  pin_hash    text not null,
  created_at  timestamptz not null default now()
);
create unique index if not exists chicago_players_name_lower
  on public.chicago_players (lower(name));

create table if not exists public.chicago_credits (
  id          bigint generated always as identity primary key,
  player      text not null references public.chicago_players (name),
  amount      numeric(12, 2) not null check (amount > 0),
  currency    text not null check (currency in ('GBP', 'USD')),
  receipt_ref text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.chicago_bets (
  id         bigint generated always as identity primary key,
  player     text not null references public.chicago_players (name),
  market_id  text not null references public.chicago_markets (id),
  pick       text not null check (pick in ('a', 'b')),
  stake      numeric(12, 2) not null check (stake > 0),
  placed_at  timestamptz not null default now()
);

create table if not exists public.chicago_training_mileage (
  runner      text primary key check (runner in ('Ben', 'Hamish')),
  miles       numeric(10, 2) not null default 0 check (miles >= 0),
  updated_at  timestamptz not null default now()
);

alter table public.chicago_markets enable row level security;
alter table public.chicago_players enable row level security;
alter table public.chicago_credits enable row level security;
alter table public.chicago_bets enable row level security;
alter table public.chicago_training_mileage enable row level security;

drop policy if exists "Chicago markets are public" on public.chicago_markets;
create policy "Chicago markets are public"
  on public.chicago_markets for select using (true);

drop policy if exists "Chicago bets are public" on public.chicago_bets;
create policy "Chicago bets are public"
  on public.chicago_bets for select using (true);

drop policy if exists "Chicago mileage is public" on public.chicago_training_mileage;
create policy "Chicago mileage is public"
  on public.chicago_training_mileage for select using (true);

revoke all on public.chicago_players, public.chicago_credits from public, anon, authenticated;
revoke all on public.chicago_markets, public.chicago_bets,
  public.chicago_training_mileage from public, anon, authenticated;
grant select on public.chicago_markets, public.chicago_bets,
  public.chicago_training_mileage to anon, authenticated;

-- Public leaderboard: share balances and stakes, but not donation amounts.
create or replace view public.chicago_leaderboard as
with credits as (
  select player, sum(amount) as starting_balance
  from public.chicago_credits
  group by player
),
market_pools as (
  select b.market_id,
         sum(b.stake) as total_pool,
         sum(b.stake) filter (where b.pick = m.result) as winning_pool
  from public.chicago_bets b
  join public.chicago_markets m on m.id = b.market_id
  where m.result is not null
  group by b.market_id
),
player_totals as (
  select c.player,
         c.starting_balance,
         coalesce(sum(b.stake), 0) as staked,
         coalesce(sum(
           case
             when m.result is null then 0
             when m.result = 'void' then b.stake
             when coalesce(mp.winning_pool, 0) = 0 then b.stake
             when b.pick = m.result then round(b.stake * mp.total_pool / mp.winning_pool, 2)
             else 0
           end
         ), 0) as returned
  from credits c
  left join public.chicago_bets b on b.player = c.player
  left join public.chicago_markets m on m.id = b.market_id
  left join market_pools mp on mp.market_id = b.market_id
  group by c.player, c.starting_balance
)
select player as name,
       staked,
       starting_balance - staked + returned as balance
from player_totals;

grant select on public.chicago_leaderboard to anon, authenticated;

create or replace function public.chicago_register_player(p_name text, p_pin text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := btrim(p_name);
begin
  if v_name is null or length(v_name) < 2 or length(v_name) > 30 then
    raise exception 'Enter a name between 2 and 30 characters.';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'Your PIN must be 4 digits.';
  end if;

  insert into public.chicago_players (name, pin_hash)
  values (v_name, crypt(p_pin, gen_salt('bf')));

  return json_build_object('name', v_name);
exception
  when unique_violation then
    raise exception 'That name is already registered. Use your existing PIN.';
end;
$$;

create or replace function public.chicago_player_balance(p_name text, p_pin text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_player public.chicago_players;
  v_starting_balance numeric(12, 2);
  v_staked numeric(12, 2) := 0;
  v_balance numeric(12, 2) := 0;
begin
  select * into v_player
  from public.chicago_players
  where lower(name) = lower(btrim(p_name));

  if not found then
    raise exception 'No account found for that name. Register first.';
  end if;
  if p_pin is null or v_player.pin_hash <> crypt(p_pin, v_player.pin_hash) then
    raise exception 'Wrong PIN for %.', v_player.name;
  end if;

  select staked, balance into v_staked, v_balance
  from public.chicago_leaderboard
  where name = v_player.name;
  v_staked := coalesce(v_staked, 0);
  v_balance := coalesce(v_balance, 0);

  select coalesce(sum(amount), 0) into v_starting_balance
  from public.chicago_credits
  where player = v_player.name;

  return json_build_object(
    'name', v_player.name,
    'starting_balance', v_starting_balance,
    'staked', v_staked,
    'balance', v_balance
  );
end;
$$;

create or replace function public.chicago_place_bet(
  p_name text,
  p_pin text,
  p_market text,
  p_pick text,
  p_stake numeric
)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_player public.chicago_players;
  v_market public.chicago_markets;
  v_balance numeric(12, 2);
begin
  select * into v_player
  from public.chicago_players
  where lower(name) = lower(btrim(p_name))
  for update;

  if not found then
    raise exception 'No account found for that name. Register first.';
  end if;
  if p_pin is null or v_player.pin_hash <> crypt(p_pin, v_player.pin_hash) then
    raise exception 'Wrong PIN for %.', v_player.name;
  end if;
  if p_stake is null or p_stake <= 0 or p_stake <> round(p_stake, 2) then
    raise exception 'Enter a stake greater than zero, to two decimal places.';
  end if;
  if p_pick is null or p_pick not in ('a', 'b') then
    raise exception 'Choose Yes or No.';
  end if;

  select * into v_market
  from public.chicago_markets
  where id = p_market;

  if not found then
    raise exception 'That market does not exist.';
  end if;
  if not v_market.is_open or v_market.result is not null
      or v_market.closes_at is null or now() >= v_market.closes_at then
    raise exception 'Betting on this market is closed.';
  end if;

  select coalesce(balance, 0) into v_balance
  from public.chicago_leaderboard
  where name = v_player.name;
  v_balance := coalesce(v_balance, 0);

  if p_stake > v_balance then
    raise exception 'You only have S£% available.', to_char(v_balance, 'FM999999990.00');
  end if;

  insert into public.chicago_bets (player, market_id, pick, stake)
  values (v_player.name, p_market, p_pick, p_stake);

  return json_build_object(
    'player', v_player.name,
    'left', v_balance - p_stake
  );
end;
$$;

revoke all on function public.chicago_register_player(text, text) from public;
revoke all on function public.chicago_player_balance(text, text) from public;
revoke all on function public.chicago_place_bet(text, text, text, text, numeric) from public;
grant execute on function public.chicago_register_player(text, text) to anon, authenticated;
grant execute on function public.chicago_player_balance(text, text) to anon, authenticated;
grant execute on function public.chicago_place_bet(text, text, text, text, numeric) to anon, authenticated;

insert into public.chicago_markets
  (id, title, details, option_a, option_b, closes_at, is_open, sort)
values
  ('hamish-pb',
   'Will Hamish beat Ben’s previous marathon PB?',
   'Yes if Hamish’s official chip time is under 4:11:00. A time of 4:11:00 or slower, or no official finish, resolves No.',
   'Yes', 'No', null, false, 1),
  ('ben-margin',
   'Will Ben finish more than 30 minutes ahead of Hamish?',
   'Yes only if both finish and Ben’s official chip time is more than 30 minutes faster. Exactly 30 minutes or less resolves No.',
   'Yes', 'No', null, false, 2),
  ('training-miles',
   'Will Hamish log more training miles than Ben?',
   'Count each runner’s recorded running miles from midnight on 1 January 2027 through the day before race day. Totals will be updated monthly; the activity-log source will be agreed before betting opens. A tie resolves No.',
   'Yes', 'No', null, false, 3),
  ('ben-finish',
   'Will Ben finish the Chicago Marathon?',
   'Yes if Ben is recorded as an official finisher; a non-start or DNF resolves No.',
   'Yes', 'No', null, false, 4),
  ('hamish-finish',
   'Will Hamish finish the Chicago Marathon?',
   'Yes if Hamish is recorded as an official finisher; a non-start or DNF resolves No.',
   'Yes', 'No', null, false, 5)
on conflict (id) do nothing;

insert into public.chicago_training_mileage (runner, miles, updated_at)
values ('Ben', 0, '2027-01-01 00:00:00-06'),
       ('Hamish', 0, '2027-01-01 00:00:00-06')
on conflict (runner) do nothing;

-- After verifying a donation, register the supporter and add one credit row.
-- The amount is credited 1:1 in the donated currency; no currency conversion.
-- Use a unique receipt/reference for each donation to prevent duplicate credits.
-- Example:
-- insert into public.chicago_credits (player, amount, currency, receipt_ref)
-- values ('Supporter Name', 25.00, 'GBP', 'unique-receipt-reference');

-- Update cumulative mileage totals each month (miles from 1 Jan 2027):
-- update public.chicago_training_mileage
-- set miles = 123.45, updated_at = now()
-- where runner = 'Hamish';

-- Before opening markets, set the confirmed marathon start time as closes_at
-- and agree/publish the mileage activity-log source. Then open the markets:
-- update public.chicago_markets
-- set closes_at = '<confirmed Chicago start timestamp>'::timestamptz, is_open = true
-- where id in ('hamish-pb', 'ben-margin', 'training-miles', 'ben-finish', 'hamish-finish');
--
-- Replace the placeholder with the confirmed Chicago Marathon start time
-- before opening; the SQL line above is an instruction, not runnable as-is.
--
-- Settle each market in SQL Editor after results are confirmed:
-- update public.chicago_markets set result = 'a' where id = 'hamish-pb'; -- Yes
-- update public.chicago_markets set result = 'b' where id = 'hamish-pb'; -- No
-- update public.chicago_markets set result = 'void' where id = 'hamish-pb';
