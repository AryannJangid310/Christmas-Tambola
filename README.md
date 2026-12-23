# Mega Christmas Tambola 2026

A festive, multiplayer online Tambola / Housie platform built for **50 players** with **zero registration** — everyone simply grabs a guaranteed-unique, randomized 3×9 digital ticket and plays live!

## Key Features
- **No Registration Needed** — Players tap once to grab one of **50 unique, cryptographically shuffled Tambola tickets** (with optional display name for the Winner Board). Players can also shuffle a fresh ticket before the game begins or reload by Ticket slot number (`1`–`50`).
- **Festive Theme** — Balanced deep pine green (`#123B32`), emerald (`#1D604B`), crimson red (`#A62E36`), champagne gold (`#D5B16C`), and warm ivory (`#FFF7E9`) with lightweight snowfall & reduced-motion toggle.
- **Mobile-Ready & Installable (PWA)** — Fixed mobile bottom nav bar, zero-overflow 3×9 tickets on phones, and `Add to Home Screen` support.
- **Built-In Christmas Music & Voice Callouts** — Procedural music-box holiday loop (*Jingle Bells* & *We Wish You a Merry Christmas*) with automatic volume ducking whenever newly revealed numbers are called out aloud with playful Tambola nicknames.
- **Live Game, Auto-Mark & Instant Claim Validation** — 5 configurable winning categories (`Early Five`, `Top Line`, `Middle Line`, `Bottom Line`, `Full House`) validated automatically against the draw log.
- **Host Control Room** (`/host`) — Auditorium Projector Mode, Start/Pause/Resume/End, Call Next Number, Auto-Call timer, Manual Pick mode, guarded Undo, Music & Voice toggles.
- **Admin Dashboard** (`/admin`) — Manage all 50 randomized tickets (view, release slot, regenerate all 50, export CSV), configure prizes & game settings, review claims, and inspect the audit log.

## Running Locally (Preview Mode — No Database Required)
```bash
npm install
npm run dev
```

Staff credentials for Local Preview Mode:
| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@company.com` | `Admin@2026` |
| Host | `host@company.com` | `Host@2026` |

## Tests & Production Build
```bash
npm test      # Verifies 1,500 unique valid tickets + all 5 winning rules
npm run build # Type-checks & builds production bundle to dist/
```

## Connecting Supabase Later
1. Run `supabase/migrations/001_initial_schema.sql` and `supabase/seed.sql` in your Supabase SQL Editor (creates the 50-ticket randomized pool).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env` (copy from `.env.example`).
3. Create Admin & Host auth users in Supabase Auth and promote their roles in `public.profiles`.
