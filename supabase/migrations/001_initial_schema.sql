-- ============================================================================
-- MEGA CHRISTMAS TAMBOLA 2026 — 50-Player Edition (No Registration Required)
-- Supabase / PostgreSQL Schema, RLS Policies & Atomic RPC Functions
-- ============================================================================
-- Generates a guaranteed-unique pool of 50 randomized 3x9 Indian Tambola
-- tickets. Players grab an instant random ticket with zero registration!
-- ============================================================================

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('admin', 'host');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.game_status as enum ('upcoming', 'live', 'paused', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.claim_status as enum ('pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.prize_rule_key as enum (
    'early_five',
    'top_line',
    'middle_line',
    'bottom_line',
    'full_house'
  );
exception when duplicate_object then null; end $$;

-- Admin & Host profiles linked to Supabase Auth
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.app_role not null default 'host',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Shared game session (default: 50 players, no registration)
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Mega Christmas Tambola',
  organization_name text not null default 'Holiday Gala 2026',
  subtitle text not null default '90 Numbers. 50 Players. Multiple Winners.',
  scheduled_at timestamptz not null default '2026-12-23T16:00:00+05:30',
  status public.game_status not null default 'upcoming',
  max_participants integer not null default 50 check (max_participants >= 1 and max_participants <= 200),
  allow_tie_winners boolean not null default true,
  auto_approve_valid_claims boolean not null default true,
  current_number integer check (current_number is null or (current_number between 1 and 90)),
  call_count integer not null default 0 check (call_count between 0 and 90),
  started_at timestamptz,
  ended_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Configurable winning categories (default: 6)
create table if not exists public.prize_categories (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  rule_key public.prize_rule_key not null,
  name text not null,
  short_label text not null,
  description text not null,
  prize_label text not null,
  prize_value_inr integer not null default 0,
  max_winners integer not null default 1 check (max_winners >= 1 and max_winners <= 20),
  display_order integer not null default 1,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, rule_key)
);

-- Pre-generated randomized unique 3x9 tickets (50 slots)
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  slot_number integer not null check (slot_number >= 1),
  ticket_code text not null unique,
  player_name text,
  grid jsonb not null,
  numbers integer[] not null check (array_length(numbers, 1) = 15),
  grid_hash text not null,
  access_token_hash text unique,
  is_claimed boolean not null default false,
  is_active boolean not null default true,
  issued_at timestamptz not null default now(),
  claimed_at timestamptz,
  unique (session_id, slot_number),
  unique (session_id, grid_hash)
);

-- Called numbers in exact draw sequence
create table if not exists public.called_numbers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  number integer not null check (number between 1 and 90),
  sequence_no integer not null check (sequence_no between 1 and 90),
  called_by uuid references public.profiles (id) on delete set null,
  called_at timestamptz not null default now(),
  unique (session_id, number),
  unique (session_id, sequence_no)
);

-- Winning claims with immutable validation snapshot
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  category_id uuid not null references public.prize_categories (id) on delete cascade,
  ticket_id uuid not null references public.tickets (id) on delete cascade,
  status public.claim_status not null default 'pending',
  auto_validated boolean not null default false,
  validation_reason text not null default '',
  claimed_at_sequence integer not null default 0,
  winning_number integer,
  matched_numbers integer[] not null default '{}',
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_notes text,
  claimed_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Immutable Audit Log
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.game_sessions (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text,
  actor_role text,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- ROLE HELPERS
-- ----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_host_or_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() in ('admin', 'host'), false);
$$;

create or replace function public.write_audit_log(
  p_session_id uuid, p_action text, p_details jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles%rowtype;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  insert into public.audit_logs (session_id, actor_id, actor_email, actor_role, action, details)
  values (p_session_id, v_profile.id, coalesce(v_profile.email, 'system'), coalesce(v_profile.role::text, 'system'), p_action, p_details);
end;
$$;

-- ----------------------------------------------------------------------------
-- AUTHENTIC 3x9 TAMBOLA TICKET GENERATOR
-- ----------------------------------------------------------------------------
create or replace function public.generate_tambola_ticket_json()
returns jsonb language plpgsql volatile as $$
declare
  v_col_counts integer[];
  v_remaining integer;
  v_c integer; v_r integer; v_attempt integer := 0;
  v_grid integer[][]; v_row_counts integer[];
  v_candidates integer[]; v_row_idx integer;
  v_col_min integer; v_col_max integer;
  v_pool integer[]; v_picked integer[]; v_sorted_col integer[];
  v_val integer; v_idx integer;
  v_result jsonb; v_row_json jsonb;
  v_flat integer[] := '{}';
begin
  loop
    v_attempt := v_attempt + 1;
    if v_attempt > 200 then raise exception 'Could not generate a valid Tambola ticket layout'; end if;

    v_col_counts := array[1,1,1,1,1,1,1,1,1];
    v_remaining := 6;
    while v_remaining > 0 loop
      v_c := 1 + floor(random() * 9)::integer;
      if v_col_counts[v_c] < 3 then
        v_col_counts[v_c] := v_col_counts[v_c] + 1;
        v_remaining := v_remaining - 1;
      end if;
    end loop;

    v_grid := array[[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]];
    v_row_counts := array[0,0,0];

    for v_idx in reverse 3..1 loop
      for v_c in 1..9 loop
        if v_col_counts[v_c] = v_idx then
          if v_idx = 3 then
            for v_r in 1..3 loop
              v_grid[v_r][v_c] := 1; v_row_counts[v_r] := v_row_counts[v_r] + 1;
            end loop;
          else
            v_candidates := '{}';
            for v_r in 1..3 loop
              if v_row_counts[v_r] < 5 then v_candidates := array_append(v_candidates, v_r); end if;
            end loop;
            if array_length(v_candidates, 1) < v_idx then v_row_counts := array[-1,-1,-1]; exit; end if;
            for v_r in reverse array_length(v_candidates, 1)..2 loop
              v_row_idx := 1 + floor(random() * v_r)::integer;
              v_val := v_candidates[v_r]; v_candidates[v_r] := v_candidates[v_row_idx]; v_candidates[v_row_idx] := v_val;
            end loop;
            for v_r in 1..v_idx loop
              v_grid[v_candidates[v_r]][v_c] := 1; v_row_counts[v_candidates[v_r]] := v_row_counts[v_candidates[v_r]] + 1;
            end loop;
          end if;
        end if;
      end loop;
      exit when v_row_counts[1] = -1;
    end loop;

    exit when v_row_counts[1] = 5 and v_row_counts[2] = 5 and v_row_counts[3] = 5;
  end loop;

  v_flat := '{}';
  for v_c in 1..9 loop
    v_col_min := case when v_c = 1 then 1 else (v_c - 1) * 10 end;
    v_col_max := case when v_c = 9 then 90 else (v_c * 10) - 1 end;
    select array_agg(n order by random()) into v_pool from generate_series(v_col_min, v_col_max) as n;
    v_picked := v_pool[1:v_col_counts[v_c]];
    select array_agg(n order by n asc) into v_sorted_col from unnest(v_picked) as n;
    v_idx := 1;
    for v_r in 1..3 loop
      if v_grid[v_r][v_c] = 1 then
        v_grid[v_r][v_c] := v_sorted_col[v_idx];
        v_flat := array_append(v_flat, v_sorted_col[v_idx]);
        v_idx := v_idx + 1;
      end if;
    end loop;
  end loop;

  v_result := '[]'::jsonb;
  for v_r in 1..3 loop
    v_row_json := '[]'::jsonb;
    for v_c in 1..9 loop
      v_row_json := v_row_json || case when v_grid[v_r][v_c] = 0 then 'null'::jsonb else to_jsonb(v_grid[v_r][v_c]) end;
    end loop;
    v_result := v_result || jsonb_build_array(v_row_json);
  end loop;

  select array_agg(n order by n asc) into v_flat from unnest(v_flat) as n;
  return jsonb_build_object(
    'grid', v_result,
    'numbers', to_jsonb(v_flat),
    'grid_hash', encode(sha256(convert_to(array_to_string(v_flat, ','), 'UTF8')), 'hex')
  );
end;
$$;

-- Generate N unique randomized tickets into a session pool
create or replace function public.generate_ticket_pool(p_session_id uuid, p_count integer default 50)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_i integer; v_data jsonb; v_code text; v_tries integer;
begin
  delete from public.claims where session_id = p_session_id;
  delete from public.tickets where session_id = p_session_id;

  for v_i in 1..p_count loop
    v_tries := 0;
    loop
      v_tries := v_tries + 1;
      if v_tries > 30 then raise exception 'Could not allocate unique ticket #%', v_i; end if;
      v_data := public.generate_tambola_ticket_json();
      exit when not exists (
        select 1 from public.tickets where session_id = p_session_id and grid_hash = v_data ->> 'grid_hash'
      );
    end loop;
    v_code := 'MCT-26-' || lpad(v_i::text, 4, '0') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 3));
    insert into public.tickets (session_id, slot_number, ticket_code, grid, numbers, grid_hash)
    values (
      p_session_id, v_i, v_code, v_data -> 'grid',
      array(select jsonb_array_elements_text(v_data -> 'numbers')::integer),
      v_data ->> 'grid_hash'
    );
  end loop;
end;
$$;

-- Strict claim validator
create or replace function public.validate_tambola_claim(
  p_grid jsonb, p_called integer[], p_rule_key public.prize_rule_key
) returns jsonb language plpgsql immutable as $$
declare
  v_row0 integer[]; v_row1 integer[]; v_row2 integer[];
  v_all integer[]; v_required integer[];
  v_matched integer[]; v_missing integer[];
  v_valid boolean := false; v_reason text := ''; v_called_count integer;
begin
  select coalesce(array_agg(e::integer), '{}') into v_row0 from jsonb_array_elements_text(p_grid -> 0) e where e is not null;
  select coalesce(array_agg(e::integer), '{}') into v_row1 from jsonb_array_elements_text(p_grid -> 1) e where e is not null;
  select coalesce(array_agg(e::integer), '{}') into v_row2 from jsonb_array_elements_text(p_grid -> 2) e where e is not null;
  v_all := v_row0 || v_row1 || v_row2;

  if p_rule_key = 'early_five' then
    select coalesce(array_agg(n order by n asc), '{}') into v_matched from unnest(v_all) n where n = any(p_called);
    v_called_count := coalesce(array_length(v_matched, 1), 0);
    v_valid := v_called_count >= 5;
    v_reason := case when v_valid
      then format('Verified: %s numbers on ticket have been called.', v_called_count)
      else format('Not yet eligible: only %s of 5 required numbers have been called.', v_called_count)
    end;
    return jsonb_build_object('valid', v_valid, 'reason', v_reason, 'matched_numbers', to_jsonb(v_matched), 'missing_numbers', '[]'::jsonb);
  end if;

  if p_rule_key = 'top_line' then v_required := v_row0;
  elsif p_rule_key = 'middle_line' then v_required := v_row1;
  elsif p_rule_key = 'bottom_line' then v_required := v_row2;
  elsif p_rule_key = 'full_house' then v_required := v_all;
  end if;

  select coalesce(array_agg(n order by n asc), '{}') into v_matched from unnest(v_required) n where n = any(p_called);
  select coalesce(array_agg(n order by n asc), '{}') into v_missing from unnest(v_required) n where not (n = any(p_called));
  v_valid := coalesce(array_length(v_missing, 1), 0) = 0;
  v_reason := case when v_valid
    then format('Verified: all %s required numbers have been called.', array_length(v_required, 1))
    else format('Claim rejected: %s required number(s) not yet called (%s).', array_length(v_missing, 1), array_to_string(v_missing, ', '))
  end;

  return jsonb_build_object('valid', v_valid, 'reason', v_reason, 'matched_numbers', to_jsonb(v_matched), 'missing_numbers', to_jsonb(v_missing));
end;
$$;

-- ----------------------------------------------------------------------------
-- RLS
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.game_sessions enable row level security;
alter table public.prize_categories enable row level security;
alter table public.tickets enable row level security;
alter table public.called_numbers enable row level security;
alter table public.claims enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_admin on public.profiles for all using (public.is_admin()) with check (public.is_admin());
create policy game_sessions_read on public.game_sessions for select using (true);
create policy game_sessions_admin on public.game_sessions for all using (public.is_admin()) with check (public.is_admin());
create policy prize_categories_read on public.prize_categories for select using (true);
create policy prize_categories_admin on public.prize_categories for all using (public.is_admin()) with check (public.is_admin());
create policy called_numbers_read on public.called_numbers for select using (true);
create policy called_numbers_host on public.called_numbers for all using (public.is_host_or_admin()) with check (public.is_host_or_admin());
create policy tickets_admin on public.tickets for all using (public.is_admin()) with check (public.is_admin());
create policy claims_host_read on public.claims for select using (public.is_host_or_admin());
create policy claims_admin on public.claims for all using (public.is_admin()) with check (public.is_admin());
create policy audit_logs_admin on public.audit_logs for select using (public.is_admin());

-- ----------------------------------------------------------------------------
-- PUBLIC & PLAYER RPCs (NO REGISTRATION!)
-- ----------------------------------------------------------------------------
create or replace function public.get_public_event_summary(p_session_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_session public.game_sessions%rowtype;
  v_total integer; v_claimed integer;
  v_categories jsonb; v_called jsonb; v_winners jsonb;
begin
  select * into v_session from public.game_sessions where id = p_session_id;
  select count(*), count(*) filter (where is_claimed) into v_total, v_claimed
    from public.tickets where session_id = p_session_id and is_active = true;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', pc.id, 'session_id', pc.session_id, 'rule_key', pc.rule_key, 'name', pc.name,
    'short_label', pc.short_label, 'description', pc.description, 'prize_label', pc.prize_label,
    'prize_value_inr', pc.prize_value_inr, 'max_winners', pc.max_winners, 'display_order', pc.display_order,
    'is_enabled', pc.is_enabled,
    'verified_count', (select count(*) from public.claims c where c.category_id = pc.id and c.status = 'verified'),
    'pending_count', (select count(*) from public.claims c where c.category_id = pc.id and c.status = 'pending')
  ) order by pc.display_order asc), '[]'::jsonb) into v_categories
  from public.prize_categories pc where pc.session_id = p_session_id;

  select coalesce(jsonb_agg(jsonb_build_object('number', cn.number, 'sequence_no', cn.sequence_no, 'called_at', cn.called_at) order by cn.sequence_no asc), '[]'::jsonb)
    into v_called from public.called_numbers cn where cn.session_id = p_session_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'claim_id', c.id, 'category_id', c.category_id, 'category_name', pc.name, 'rule_key', pc.rule_key,
    'prize_label', pc.prize_label, 'prize_value_inr', pc.prize_value_inr,
    'winner_name', coalesce(t.player_name, 'Player #' || lpad(t.slot_number::text, 2, '0')),
    'slot_number', t.slot_number, 'ticket_code', t.ticket_code,
    'winning_number', c.winning_number, 'claimed_at_sequence', c.claimed_at_sequence,
    'matched_numbers', c.matched_numbers, 'claimed_at', c.claimed_at
  ) order by pc.display_order asc, c.claimed_at asc), '[]'::jsonb) into v_winners
  from public.claims c
  join public.prize_categories pc on pc.id = c.category_id
  join public.tickets t on t.id = c.ticket_id
  where c.session_id = p_session_id and c.status = 'verified';

  return jsonb_build_object(
    'session', to_jsonb(v_session),
    'total_tickets', v_total,
    'claimed_count', v_claimed,
    'available_count', greatest(0, v_total - v_claimed),
    'categories', v_categories,
    'called_numbers', v_called,
    'winners', v_winners
  );
end;
$$;

create or replace function public.grab_random_ticket(p_session_id uuid, p_player_name text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_t public.tickets%rowtype;
  v_token text;
begin
  perform pg_advisory_xact_lock(hashtext('grab_' || p_session_id::text));
  select * into v_t from public.tickets
    where session_id = p_session_id and is_active = true and is_claimed = false
    order by random() limit 1 for update;
  if not found then raise exception 'All randomized tickets have already been handed out!'; end if;

  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  update public.tickets
    set is_claimed = true,
        player_name = nullif(left(trim(coalesce(p_player_name, '')), 40), ''),
        claimed_at = now(),
        access_token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex')
    where id = v_t.id returning * into v_t;

  return jsonb_build_object(
    'access_token', v_token,
    'ticket', jsonb_build_object(
      'id', v_t.id, 'slot_number', v_t.slot_number, 'ticket_code', v_t.ticket_code,
      'player_name', coalesce(v_t.player_name, 'Player #' || lpad(v_t.slot_number::text, 2, '0')),
      'grid', v_t.grid, 'numbers', v_t.numbers, 'issued_at', v_t.issued_at, 'claimed_at', v_t.claimed_at
    ),
    'my_claims', '[]'::jsonb
  );
end;
$$;

create or replace function public.get_ticket_by_token(p_access_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_hash text := encode(sha256(convert_to(coalesce(p_access_token, ''), 'UTF8')), 'hex');
  v_t public.tickets%rowtype; v_claims jsonb;
begin
  select * into v_t from public.tickets where access_token_hash = v_hash and is_active = true;
  if not found then return null; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'category_id', c.category_id, 'status', c.status,
    'validation_reason', c.validation_reason, 'winning_number', c.winning_number, 'claimed_at', c.claimed_at
  ) order by c.claimed_at desc), '[]'::jsonb) into v_claims
  from public.claims c where c.ticket_id = v_t.id;

  return jsonb_build_object(
    'ticket', jsonb_build_object(
      'id', v_t.id, 'slot_number', v_t.slot_number, 'ticket_code', v_t.ticket_code,
      'player_name', coalesce(v_t.player_name, 'Player #' || lpad(v_t.slot_number::text, 2, '0')),
      'grid', v_t.grid, 'numbers', v_t.numbers, 'issued_at', v_t.issued_at, 'claimed_at', v_t.claimed_at
    ),
    'my_claims', v_claims
  );
end;
$$;

create or replace function public.submit_claim(p_access_token text, p_category_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_hash text := encode(sha256(convert_to(coalesce(p_access_token, ''), 'UTF8')), 'hex');
  v_t public.tickets%rowtype; v_cat public.prize_categories%rowtype; v_session public.game_sessions%rowtype;
  v_called integer[]; v_verified_count integer; v_validation jsonb; v_is_valid boolean;
  v_reason text; v_status public.claim_status; v_matched integer[];
  v_claim public.claims%rowtype; v_last_seq integer; v_last_num integer;
begin
  select * into v_t from public.tickets where access_token_hash = v_hash and is_active = true;
  if not found then raise exception 'Grab a ticket first before claiming a prize.'; end if;

  select * into v_cat from public.prize_categories where id = p_category_id for update;
  if not found or not v_cat.is_enabled then raise exception 'This prize category is not available.'; end if;

  select * into v_session from public.game_sessions where id = v_cat.session_id;
  if v_session.status not in ('live', 'paused') then raise exception 'Claims are only open while the game is live.'; end if;

  if exists (select 1 from public.claims where ticket_id = v_t.id and category_id = v_cat.id and status in ('verified', 'pending')) then
    raise exception 'You have already submitted a claim for %.', v_cat.name;
  end if;

  select count(*) into v_verified_count from public.claims where category_id = v_cat.id and status = 'verified';
  select coalesce(max(sequence_no), 0) into v_last_seq from public.called_numbers where session_id = v_session.id;
  select number into v_last_num from public.called_numbers where session_id = v_session.id and sequence_no = v_last_seq;

  if v_verified_count >= v_cat.max_winners then
    if not (v_session.allow_tie_winners and exists (select 1 from public.claims where category_id = v_cat.id and status = 'verified' and claimed_at_sequence = v_last_seq)) then
      raise exception '% has already been claimed!', v_cat.name;
    end if;
  end if;

  select coalesce(array_agg(number order by sequence_no asc), '{}') into v_called from public.called_numbers where session_id = v_session.id;
  v_validation := public.validate_tambola_claim(v_t.grid, v_called, v_cat.rule_key);
  v_is_valid := (v_validation ->> 'valid')::boolean;
  v_reason := v_validation ->> 'reason';
  v_matched := array(select jsonb_array_elements_text(v_validation -> 'matched_numbers')::integer);

  v_status := case when not v_is_valid then 'rejected' when v_session.auto_approve_valid_claims then 'verified' else 'pending' end;

  insert into public.claims (session_id, category_id, ticket_id, status, auto_validated, validation_reason, claimed_at_sequence, winning_number, matched_numbers, reviewed_at)
  values (v_session.id, v_cat.id, v_t.id, v_status, v_is_valid, v_reason, v_last_seq, v_last_num, v_matched, case when v_status in ('verified','rejected') then now() else null end)
  returning * into v_claim;

  return jsonb_build_object(
    'claim_id', v_claim.id, 'status', v_claim.status, 'valid', v_is_valid, 'reason', v_reason,
    'category_name', v_cat.name, 'prize_label', v_cat.prize_label, 'matched_numbers', to_jsonb(v_matched), 'winning_number', v_last_num
  );
end;
$$;

grant execute on function public.get_public_event_summary(uuid) to anon, authenticated;
grant execute on function public.grab_random_ticket(uuid, text) to anon, authenticated;
grant execute on function public.get_ticket_by_token(text) to anon, authenticated;
grant execute on function public.submit_claim(text, uuid) to anon, authenticated;

do $$ begin alter publication supabase_realtime add table public.game_sessions; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.called_numbers; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.claims; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.prize_categories; exception when duplicate_object then null; end $$;
