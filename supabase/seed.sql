-- ============================================================================
-- MEGA CHRISTMAS TAMBOLA 2026 — Seed Data (50 Randomized Tickets)
-- ============================================================================

insert into public.game_sessions (
  id, title, organization_name, subtitle, scheduled_at, status,
  max_participants, allow_tie_winners, auto_approve_valid_claims
) values (
  '00000000-0000-4000-8000-000000002026',
  'Mega Christmas Tambola',
  'Holiday Gala 2026',
  '90 Numbers. 50 Players. Multiple Winners.',
  '2026-12-23T16:00:00+05:30',
  'upcoming',
  50,
  true,
  true
) on conflict (id) do nothing;

insert into public.prize_categories (
  session_id, rule_key, name, short_label, description, prize_label, prize_value_inr, max_winners, display_order, is_enabled
) values
  ('00000000-0000-4000-8000-000000002026', 'early_five', 'Early Five (Jaldi 5)', 'Early 5', 'First player to mark any 5 numbers anywhere on their ticket.', '', 0, 1, 1, true),
  ('00000000-0000-4000-8000-000000002026', 'top_line', 'Top Line', 'Top Row', 'All 5 numbers in the top row of your ticket.', '', 0, 1, 2, true),
  ('00000000-0000-4000-8000-000000002026', 'middle_line', 'Middle Line', 'Mid Row', 'All 5 numbers in the middle row of your ticket.', '', 0, 1, 3, true),
  ('00000000-0000-4000-8000-000000002026', 'bottom_line', 'Bottom Line', 'Bot Row', 'All 5 numbers in the bottom row of your ticket.', '', 0, 1, 4, true),
  ('00000000-0000-4000-8000-000000002026', 'full_house', 'Full House (Bumper)', 'Full House', 'All 15 numbers on your digital Tambola ticket.', '', 0, 1, 5, true)
on conflict (session_id, rule_key) do nothing;

-- Pre-generate 50 guaranteed-unique randomized Tambola tickets
select public.generate_ticket_pool('00000000-0000-4000-8000-000000002026', 50);
