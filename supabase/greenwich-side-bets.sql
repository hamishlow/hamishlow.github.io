-- =========================================================
-- Greenwich Side Bets: a separate, unlisted book for the Greenwich Grind
-- Lives in the same Supabase project as the Stumble Bookies, but in its own
-- tables, so it has its own bets, its own players and PINs, and its own
-- 100 Stumble Pounds each.
-- Paste this whole file into Supabase > SQL Editor and click Run.
-- Safe to run once (it needs greenwich-bets.sql to have been run first).
-- =========================================================

create extension if not exists pgcrypto with schema extensions;

-- One row per bet. To settle one, set result to
-- 'a' (option_a won), 'b' (option_b won) or 'void' (refund everyone).
create table side_markets (
  id         text primary key,
  title      text not null,
  option_a   text not null,
  option_b   text not null,
  closes_at  timestamptz not null,
  result     text check (result in ('a', 'b', 'void')),
  sort       int not null default 0
);

-- Bettors. The PIN is stored hashed and this table is never readable from the website.
create table side_players (
  name        text primary key,
  pin_hash    text not null,
  created_at  timestamptz not null default now()
);
create unique index side_players_name_lower on side_players (lower(name));

create table side_bets (
  id         bigint generated always as identity primary key,
  player     text not null references side_players (name),
  market_id  text not null references side_markets (id),
  pick       text not null check (pick in ('a', 'b')),
  stake      int  not null check (stake > 0),
  placed_at  timestamptz not null default now()
);

-- The website can read bets and markets, and nothing else.
-- All writes go through place_side_bet() below.
alter table side_markets enable row level security;
alter table side_players enable row level security;
alter table side_bets    enable row level security;
create policy "public can read side markets" on side_markets for select using (true);
create policy "public can read side bets"    on side_bets    for select using (true);
grant select on side_markets, side_bets to anon, authenticated;

-- Place a side bet. Creates the player on their first bet (name + 4-digit PIN),
-- checks the PIN after that, and stops anyone staking more than 100 in total.
create or replace function place_side_bet(p_name text, p_pin text, p_market text, p_pick text, p_stake int)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name   text := btrim(p_name);
  v_player side_players;
  v_market side_markets;
  v_staked int;
begin
  if v_name is null or length(v_name) < 2 or length(v_name) > 30 then
    raise exception 'Enter a name between 2 and 30 characters.';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'Your PIN must be 4 digits.';
  end if;

  select * into v_player from side_players where lower(name) = lower(v_name) for update;
  if not found then
    insert into side_players (name, pin_hash)
    values (v_name, crypt(p_pin, gen_salt('bf')))
    returning * into v_player;
  elsif v_player.pin_hash <> crypt(p_pin, v_player.pin_hash) then
    raise exception 'Wrong PIN for %.', v_player.name;
  end if;

  select * into v_market from side_markets where id = p_market;
  if not found then
    raise exception 'That bet does not exist.';
  end if;
  if v_market.result is not null or now() >= v_market.closes_at then
    raise exception 'Betting on this has closed.';
  end if;
  if p_pick is null or p_pick not in ('a', 'b') then
    raise exception 'Pick a side.';
  end if;
  if p_stake is null or p_stake < 1 then
    raise exception 'Stake at least 1 Stumble Pound.';
  end if;

  select coalesce(sum(stake), 0) into v_staked from side_bets where player = v_player.name;
  if v_staked + p_stake > 100 then
    raise exception 'You only have % Stumble Pounds left.', 100 - v_staked;
  end if;

  insert into side_bets (player, market_id, pick, stake)
  values (v_player.name, p_market, p_pick, p_stake);

  return json_build_object('player', v_player.name, 'left', 100 - v_staked - p_stake);
end;
$$;

-- ===== The side bets =====
-- Add one line per bet. Yes/No bets: option_a = Yes, option_b = No.
-- Betting closes at the 9am start (London time = UTC in November).
-- Example (delete the leading "--" to use it):
-- insert into side_markets (id, title, option_a, option_b, closes_at, sort) values
--   ('example', 'Example: who finishes ahead?', 'Person A', 'Person B', '2026-11-28 09:00:00+00', 1);

-- =========================================================
-- Passcode lock (added 27 Nov 2026). Run this section once.
-- After this the website can no longer read the side-bet tables directly:
-- it has to call get_side_book() with the passcode, and place_side_bet()
-- also checks it. The passcode itself is NOT in this file (the repo is
-- public). Set it separately in the SQL Editor with:
--   insert into side_settings (id, code_hash) values (1, crypt('YOUR-CODE', gen_salt('bf')))
--   on conflict (id) do update set code_hash = excluded.code_hash;
-- =========================================================

create table side_settings (
  id         int primary key check (id = 1),
  code_hash  text not null
);
alter table side_settings enable row level security;

-- Stop the website reading the tables directly.
drop policy "public can read side markets" on side_markets;
drop policy "public can read side bets"    on side_bets;
revoke select on side_markets, side_bets from anon, authenticated;

-- Raises an error unless the passcode is right.
create or replace function side_check_code(p_code text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select code_hash into v_hash from side_settings where id = 1;
  if v_hash is null or p_code is null or v_hash <> crypt(p_code, v_hash) then
    raise exception 'Wrong passcode.';
  end if;
end;
$$;
revoke execute on function side_check_code(text) from public, anon, authenticated;

-- Everything the page shows, for someone with the passcode.
create or replace function get_side_book(p_code text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform side_check_code(p_code);
  return json_build_object(
    'markets', coalesce((select json_agg(m order by m.sort) from side_markets m), '[]'::json),
    'bets',    coalesce((select json_agg(b order by b.placed_at) from side_bets b), '[]'::json)
  );
end;
$$;
grant execute on function get_side_book(text) to anon, authenticated;

-- Replace place_side_bet with a version that needs the passcode too.
drop function place_side_bet(text, text, text, text, int);
create or replace function place_side_bet(p_code text, p_name text, p_pin text, p_market text, p_pick text, p_stake int)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name   text := btrim(p_name);
  v_player side_players;
  v_market side_markets;
  v_staked int;
begin
  perform side_check_code(p_code);
  if v_name is null or length(v_name) < 2 or length(v_name) > 30 then
    raise exception 'Enter a name between 2 and 30 characters.';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    raise exception 'Your PIN must be 4 digits.';
  end if;

  select * into v_player from side_players where lower(name) = lower(v_name) for update;
  if not found then
    insert into side_players (name, pin_hash)
    values (v_name, crypt(p_pin, gen_salt('bf')))
    returning * into v_player;
  elsif v_player.pin_hash <> crypt(p_pin, v_player.pin_hash) then
    raise exception 'Wrong PIN for %.', v_player.name;
  end if;

  select * into v_market from side_markets where id = p_market;
  if not found then
    raise exception 'That bet does not exist.';
  end if;
  if v_market.result is not null or now() >= v_market.closes_at then
    raise exception 'Betting on this has closed.';
  end if;
  if p_pick is null or p_pick not in ('a', 'b') then
    raise exception 'Pick a side.';
  end if;
  if p_stake is null or p_stake < 1 then
    raise exception 'Stake at least 1 Stumble Pound.';
  end if;

  select coalesce(sum(stake), 0) into v_staked from side_bets where player = v_player.name;
  if v_staked + p_stake > 100 then
    raise exception 'You only have % Stumble Pounds left.', 100 - v_staked;
  end if;

  insert into side_bets (player, market_id, pick, stake)
  values (v_player.name, p_market, p_pick, p_stake);

  return json_build_object('player', v_player.name, 'left', 100 - v_staked - p_stake);
end;
$$;
grant execute on function place_side_bet(text, text, text, text, text, int) to anon, authenticated;

-- ===== Side bets added 27 Nov 2026 =====
insert into side_markets (id, title, option_a, option_b, closes_at, sort) values
  ('ani-shona-walk', 'Ani vs Shona on the walk: who finishes ahead?', 'Ani', 'Shona', '2026-11-28 09:00:00+00', 1);
