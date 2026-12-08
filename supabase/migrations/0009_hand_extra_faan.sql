-- Extra faan past the cap: a hand at the table's cap that carries more on top
-- of it - flowers on a limit hand, or anything else the table counts - and is
-- paid at the total. Only meaningful under the rule of the same name, which
-- lives in the game's rules snapshot; the hand only records how many.
--
-- Not nullable, defaulting to 0, the same way is_limit is: a hand without
-- extras has a true answer, and it is none.
--
-- Requires 0008. Safe to run more than once.

alter table public.hands
  add column if not exists extra_faan smallint not null default 0;

comment on column public.hands.extra_faan is
  'Faan counted past the cap on a win, when the game''s rules allow it. 0 otherwise.';

alter table public.hands drop constraint if exists hands_extra_faan_shape;
alter table public.hands
  add constraint hands_extra_faan_shape check (
    extra_faan >= 0
    and (extra_faan = 0 or type in ('ceot_cung', 'zi_mo'))
  );

-- The shared view returns whatever a hand carries, or a shared game shows
-- the wrong payouts rather than merely missing a column.
drop function if exists public.shared_game_hands(text);
create function public.shared_game_hands(slug text)
returns table (
  id uuid,
  seq integer,
  type public.hand_type,
  winner_seat smallint,
  discarder_seat smallint,
  offender_seat smallint,
  faan integer,
  patterns jsonb,
  is_limit boolean,
  tiles jsonb,
  recorded_at timestamptz,
  liable_seat smallint,
  liability_reason text,
  adjustment jsonb,
  extra_faan smallint
)
language sql
stable
security definer
set search_path = public
as $$
  select h.id, h.seq, h.type, h.winner_seat, h.discarder_seat, h.offender_seat,
         h.faan, h.patterns, h.is_limit, h.tiles, h.recorded_at,
         h.liable_seat, h.liability_reason, h.adjustment, h.extra_faan
    from public.hands h
    join public.games g on g.id = h.game_id
   where g.share_slug = slug
   order by h.seq;
$$;

revoke all on function public.shared_game_hands(text) from public;
grant execute on function public.shared_game_hands(text) to anon, authenticated;
