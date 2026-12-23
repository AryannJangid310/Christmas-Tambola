import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Gift,
  Play,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Ticket,
  Trophy,
} from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import {
  ChristmasTreeIllustration,
  GiftBoxIllustration,
  OrnamentBadge,
} from '../components/FestiveArt';
import { GameStatusBadge } from '../components/StatusBadge';

function useCountdown(targetIso: string) {
  const [diff, setDiff] = useState(() => Math.max(0, new Date(targetIso).getTime() - Date.now()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setDiff(Math.max(0, new Date(targetIso).getTime() - Date.now()));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);

  return { days, hours, mins, secs };
}

export function HomePage() {
  const { summary, playerSession, reducedMotion } = useTambola();
  const scheduledIso = summary?.session.scheduled_at ?? '2026-12-23T16:00:00+05:30';
  const countdown = useCountdown(scheduledIso);

  const session = summary?.session;
  const availableCount = summary?.available_count ?? 1;

  const formattedDate = session
    ? new Intl.DateTimeFormat('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(session.scheduled_at))
    : 'Wednesday, 23 December 2026';

  const formattedTime = session
    ? new Intl.DateTimeFormat('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZoneName: 'short',
      }).format(new Date(session.scheduled_at))
    : '4:00 PM IST';

  const enabledCategories = (summary?.categories ?? []).filter((c) => c.is_enabled);

  return (
    <div className="relative">
      {/* HERO SECTION */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-16">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#A62E36]/85 border border-[#D5B16C]/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#FFF7E9] mb-5 shadow-md">
              <Sparkles className="w-3.5 h-3.5 text-[#E8CF99]" />
              {session?.organization_name ?? 'HOLIDAY GALA 2026'} PRESENTS
            </div>

            <h1 className="font-display text-5xl sm:text-6xl xl:text-7xl font-bold leading-[1.03] tracking-tight text-[#FFF7E9]">
              MEGA CHRISTMAS{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F7E5B8] via-[#D5B16C] to-[#E8CF99]">
                TAMBOLA
              </span>
            </h1>

            <p className="mt-4 text-lg sm:text-xl text-[#FFF7E9]/85 font-medium max-w-xl mx-auto lg:mx-0">
              {session?.subtitle ?? '90 Numbers. 50 Players. Multiple Winners.'}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-sm text-[#FFF7E9]/90">
              <span className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-[#D5B16C]/25 px-3.5 py-2">
                <CalendarDays className="w-4 h-4 text-[#D5B16C]" />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-[#D5B16C]/25 px-3.5 py-2">
                <Clock className="w-4 h-4 text-[#D5B16C]" />
                {formattedTime}
              </span>
              {session && <GameStatusBadge status={session.status} />}
            </div>

            {/* Instant No-Registration CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
              {session?.status === 'live' ? (
                <Link
                  to="/game"
                  className="btn-festive-red inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl text-sm sm:text-base font-bold tracking-wide"
                >
                  <Play className="w-5 h-5 fill-current" />
                  JOIN LIVE GAME NOW
                </Link>
              ) : session?.status === 'completed' ? (
                <Link
                  to="/winners"
                  className="btn-gold inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl text-sm sm:text-base font-bold tracking-wide"
                >
                  <Trophy className="w-5 h-5" />
                  VIEW FINAL WINNERS
                </Link>
              ) : playerSession ? (
                <Link
                  to="/ticket"
                  className="btn-gold inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl text-sm sm:text-base font-bold tracking-wide"
                >
                  <Ticket className="w-5 h-5" />
                  VIEW MY RANDOM TICKET
                </Link>
              ) : availableCount > 0 ? (
                <Link
                  to="/ticket"
                  className="btn-gold inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl text-sm sm:text-base font-bold tracking-wide"
                >
                  <Shuffle className="w-5 h-5" />
                  GET MY RANDOM TICKET
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white/10 border border-[#D5B16C]/30 text-[#FFF7E9]/80 text-sm font-semibold">
                  All Tickets Handed Out
                </span>
              )}

              <Link
                to="/game"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-white/8 hover:bg-white/14 border border-[#D5B16C]/35 text-[#FFF7E9] text-sm sm:text-base font-semibold transition-colors"
              >
                Watch Live Board
              </Link>
            </div>
          </motion.div>

          {/* Right Festive Hero Crimson Card */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="card-crimson rounded-3xl p-6 sm:p-8 relative overflow-hidden">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#E8CF99] font-semibold">
                    {session?.status === 'live'
                      ? 'Current Called Number'
                      : session?.status === 'completed'
                        ? 'Event Concluded'
                        : 'Countdown to Kickoff'}
                  </p>
                  <p className="text-sm text-[#FFF7E9]/80 mt-1">
                    {session?.status === 'live'
                      ? `${session.call_count} of 90 numbers called`
                      : session?.status === 'completed'
                        ? `${summary?.winners.length ?? 0} prize winner(s) crowned`
                        : 'No registration — just grab one of 50 random tickets!'}
                  </p>
                </div>
                <ChristmasTreeIllustration className="w-20 h-24 shrink-0 -mt-2 -mr-2" />
              </div>

              {session?.status === 'live' || session?.status === 'paused' ? (
                <div className="my-6 flex flex-col items-center">
                  <OrnamentBadge
                    number={session.current_number}
                    size="lg"
                    variant={session.status === 'live' ? 'gold' : 'emerald'}
                  />
                  <Link
                    to="/game"
                    className="mt-5 text-sm font-semibold text-[#E8CF99] hover:underline underline-offset-4"
                  >
                    Watch live board & auto-mark your ticket →
                  </Link>
                </div>
              ) : (
                <div className="my-6 grid grid-cols-4 gap-2.5 sm:gap-3">
                  {[
                    { label: 'Days', val: countdown.days },
                    { label: 'Hours', val: countdown.hours },
                    { label: 'Mins', val: countdown.mins },
                    { label: 'Secs', val: countdown.secs },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-2xl bg-[#123B32]/85 border border-[#D5B16C]/50 py-3.5 text-center shadow-inner"
                    >
                      <p className="font-display text-3xl sm:text-4xl font-bold text-[#E8CF99] tabular-nums">
                        {String(unit.val).padStart(2, '0')}
                      </p>
                      <p className="text-[10px] uppercase tracking-widest text-[#FFF7E9]/65 mt-0.5">
                        {unit.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Winner count footer (player count hidden on public page) */}
              <div className="pt-5 border-t border-[#D5B16C]/30 flex items-center justify-between text-xs text-[#FFF7E9]/80">
                <span>Unique randomized tickets ready</span>
                <span className="font-bold text-[#E8CF99]">
                  {summary?.winners.length ?? 0} Winners Announced
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* LIVE WINNER TICKER */}
      {summary && summary.winners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
          <div className="card-ivory rounded-3xl p-5 sm:p-6 border-2 border-[#D5B16C]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-6 h-6 text-[#A62E36]" />
                <h2 className="font-display text-2xl font-bold text-[#123B32]">
                  Live Winner Highlights
                </h2>
              </div>
              <Link
                to="/winners"
                className="text-sm font-semibold text-[#A62E36] hover:underline underline-offset-4"
              >
                Full Winner Board →
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {summary.winners.slice(0, 6).map((w) => (
                <div
                  key={w.claim_id}
                  className="rounded-2xl bg-white border border-[#D5B16C]/50 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider font-bold text-[#A62E36]">
                      {w.category_name}
                    </p>
                    <p className="font-semibold text-[#123B32] truncate">{w.winner_name}</p>
                    <p className="text-xs text-[#123B32]/65 font-mono truncate">{w.ticket_code}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] px-2 py-1 rounded-lg bg-[#123B32] text-[#E8CF99]">
                    #{w.winning_number ?? '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* HOW TO PLAY (3 SIMPLE STEPS — NO REGISTRATION!) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
            Zero Registration • Instant Play
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#FFF7E9] mt-2">
            How to Play
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Grab a Random Ticket',
              desc: 'Tap once to get one of 50 completely unique, randomized 3×9 Indian Tambola tickets — no email or sign-up needed.',
              icon: Shuffle,
            },
            {
              step: '02',
              title: 'Play Live Together',
              desc: 'As numbers 1–90 are drawn and called out aloud, matching squares highlight automatically with chimes & festive music.',
              icon: Sparkles,
            },
            {
              step: '03',
              title: 'Claim & Celebrate',
              desc: 'Hit Claim when a pattern completes. Every claim is verified instantly against the official draw board with confetti!',
              icon: Trophy,
            },
          ].map((item, idx) => (
            <div key={item.step} className="card-pine rounded-3xl p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${
                    idx === 1
                      ? 'bg-[#A62E36]/80 border-[#D5B16C]/60 text-[#FFF7E9]'
                      : 'bg-[#D5B16C]/15 border-[#D5B16C]/35 text-[#E8CF99]'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="font-display text-3xl font-bold text-[#D5B16C]/55">
                  {item.step}
                </span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#FFF7E9]">{item.title}</h3>
              <p className="text-sm text-[#FFF7E9]/75 mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FIVE WINNING CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
              How You Can Win
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#FFF7E9] mt-2">
              Five Winning Categories
            </h2>
          </div>
          <Link
            to="/rules"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E8CF99] hover:underline underline-offset-4"
          >
            See ticket pattern diagrams & rules <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {enabledCategories.map((cat) => {
            const wonCount = cat.verified_count ?? 0;
            const claimed = wonCount >= cat.max_winners;
            return (
              <div
                key={cat.id}
                className="card-ivory rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A62E36]/10 text-[#A62E36] border border-[#A62E36]/25 px-3 py-1 text-xs font-bold">
                      <Gift className="w-3.5 h-3.5" />
                      #{cat.display_order}
                    </div>
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Won
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[#123B32]/60">
                        {cat.max_winners} winner{cat.max_winners > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-3xl font-bold text-[#123B32] mt-4">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-[#123B32]/80 mt-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#D5B16C]/45 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1D604B]">
                    {claimed ? 'Winner Announced' : 'Open to Claim Live'}
                  </span>
                  <GiftBoxIllustration className="w-10 h-10 shrink-0 opacity-85" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAIR PLAY BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
        <div className="card-crimson rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#D5B16C]/20 border border-[#D5B16C]/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#E8CF99]" />
            </div>
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FFF7E9]">
                50 Randomized Tickets • 100% Fair Play
              </h3>
              <p className="text-sm text-[#FFF7E9]/85 mt-1 max-w-2xl leading-relaxed">
                Every ticket is cryptographically shuffled and verified unique using authentic Indian
                Tambola rules. No two players ever receive the same ticket, and every claim is
                checked automatically against the live draw sequence.
              </p>
            </div>
          </div>
          <Link to="/ticket" className="btn-gold px-6 py-3 rounded-xl text-sm font-bold shrink-0">
            Grab My Ticket
          </Link>
        </div>
      </section>
    </div>
  );
}
