import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Hand,
  Loader2,
  Mic,
  MicOff,
  Music,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import { NUMBER_NICKNAMES } from '../lib/constants';
import { getRuleProgress } from '../lib/tambolaEngine';
import { fireWinnerConfetti } from '../lib/confetti';
import { playMarkTick, playWinnerFanfare } from '../lib/audio';
import { OrnamentBadge } from '../components/FestiveArt';
import { GameStatusBadge } from '../components/StatusBadge';
import { NumberBoard90 } from '../components/NumberBoard90';
import { TambolaTicketCard } from '../components/TambolaTicketCard';
import type { ClaimSubmitResult } from '../types/tambola';

export function LiveGamePage() {
  const {
    summary,
    playerSession,
    grabRandomTicket,
    autoMark,
    setAutoMark,
    soundMuted,
    speechEnabled,
    setSpeechEnabled,
    bgMusicEnabled,
    setBgMusicEnabled,
    reducedMotion,
    submitClaim,
    lastRealtimeNumber,
    pushToast,
  } = useTambola();

  const [quickName, setQuickName] = useState('');
  const [grabbing, setGrabbing] = useState(false);
  const [manualMarks, setManualMarks] = useState<Set<number>>(() => new Set());
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimResult, setClaimResult] = useState<ClaimSubmitResult | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [boardTab, setBoardTab] = useState<'ticket' | 'board'>('ticket');
  const [revealKey, setRevealKey] = useState(0);

  const session = summary?.session;
  const calledList = summary?.called_numbers ?? [];
  const calledNumbers = useMemo(() => calledList.map((c) => c.number), [calledList]);
  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);
  const latestNumber = session?.current_number ?? null;

  useEffect(() => {
    if (lastRealtimeNumber !== null) {
      setRevealKey((k) => k + 1);
    }
  }, [lastRealtimeNumber, calledNumbers.length]);

  const recentCalls = useMemo(
    () => [...calledList].sort((a, b) => b.sequence_no - a.sequence_no).slice(0, 10),
    [calledList]
  );

  const ticketNumberSet = useMemo(
    () => new Set(playerSession?.ticket.numbers ?? []),
    [playerSession]
  );

  const enabledCategories = useMemo(
    () => (summary?.categories ?? []).filter((c) => c.is_enabled),
    [summary]
  );

  const myClaimByCategory = useMemo(() => {
    const map = new Map<string, string>();
    playerSession?.my_claims.forEach((c) => {
      if (!map.has(c.category_id) || c.status === 'verified' || c.status === 'pending') {
        map.set(c.category_id, c.status);
      }
    });
    return map;
  }, [playerSession]);

  const handleQuickGrab = async () => {
    setGrabbing(true);
    setClaimError(null);
    try {
      const data = await grabRandomTicket(quickName);
      pushToast({
        tone: 'success',
        title: `Got Ticket #${String(data.ticket.slot_number).padStart(2, '0')}!`,
        description: 'Good luck — watch numbers highlight live!',
      });
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Could not grab a ticket.');
    } finally {
      setGrabbing(false);
    }
  };

  const handleToggleMark = (num: number) => {
    if (autoMark) return;
    setManualMarks((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
    playMarkTick(soundMuted);
  };

  const handleClaim = async (categoryId: string) => {
    setClaimError(null);
    setClaimingId(categoryId);
    try {
      const res = await submitClaim(categoryId);
      setClaimResult(res);
      if (res.status === 'verified') {
        fireWinnerConfetti(reducedMotion);
        playWinnerFanfare(soundMuted);
      }
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Unable to submit claim.');
    } finally {
      setClaimingId(null);
    }
  };

  const nickname = latestNumber ? NUMBER_NICKNAMES[latestNumber] : null;
  const isLatestOnMyTicket = latestNumber !== null && ticketNumberSet.has(latestNumber);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Top Status & Current Number Stage */}
      <section className="card-crimson rounded-3xl p-5 sm:p-7 mb-6">
        <div className="grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-center justify-center gap-4 text-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${revealKey}-${latestNumber ?? 'none'}`}
                initial={reducedMotion ? false : { scale: 0.6, opacity: 0, rotate: -10 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ scale: 0.85, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              >
                <OrnamentBadge
                  number={latestNumber}
                  size="lg"
                  variant={isLatestOnMyTicket ? 'gold' : 'emerald'}
                />
              </motion.div>
            </AnimatePresence>

            <div>
              {session && <GameStatusBadge status={session.status} />}
              <p className="font-display text-2xl font-bold text-[#FFF7E9] mt-2">
                {latestNumber
                  ? nickname || `Number ${latestNumber}`
                  : session?.status === 'upcoming'
                    ? 'Waiting for Host to Start'
                    : 'First Number Coming Up...'}
              </p>
              {isLatestOnMyTicket && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#D5B16C] px-3 py-0.5 text-xs font-bold text-[#123B32]">
                  <Sparkles className="w-3.5 h-3.5" />
                  It’s on your ticket!
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#E8CF99] font-semibold">
                  Live Tambola Hall
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FFF7E9]">
                  {session?.call_count ?? 0} / 90 Numbers Called
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBgMusicEnabled(!bgMusicEnabled)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors ${
                    bgMusicEnabled
                      ? 'bg-[#D5B16C] text-[#123B32] border-[#FFF7E9]'
                      : 'bg-white/10 text-[#FFF7E9] border-[#D5B16C]/35 hover:bg-white/15'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  {bgMusicEnabled ? 'Music ON' : 'Music OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setSpeechEnabled(!speechEnabled)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors ${
                    speechEnabled
                      ? 'bg-[#1D604B] text-[#FFF7E9] border-[#D5B16C]/60'
                      : 'bg-white/10 text-[#FFF7E9]/80 border-[#D5B16C]/35 hover:bg-white/15'
                  }`}
                >
                  {speechEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  {speechEnabled ? 'Callouts ON' : 'Callouts OFF'}
                </button>
                <Link
                  to="/winners"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D5B16C]/20 hover:bg-[#D5B16C]/30 border border-[#D5B16C]/40 text-[#E8CF99]"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  {summary?.winners.length ?? 0} Winners
                </Link>
              </div>
            </div>

            <div className="h-2 rounded-full bg-[#123B32]/85 overflow-hidden border border-[#D5B16C]/25">
              <div
                className="h-full bg-gradient-to-r from-[#D5B16C] to-[#E8CF99] transition-all duration-300"
                style={{ width: `${((session?.call_count ?? 0) / 90) * 100}%` }}
              />
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#FFF7E9]/70 mb-2">
                Recently Called (Latest First)
              </p>
              {recentCalls.length === 0 ? (
                <p className="text-sm text-[#FFF7E9]/75 italic">
                  No numbers called yet. Numbers will appear and be called out aloud live!
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentCalls.map((entry, idx) => {
                    const hit = ticketNumberSet.has(entry.number);
                    return (
                      <div
                        key={entry.sequence_no}
                        className={`w-11 h-11 rounded-full flex flex-col items-center justify-center border font-bold tabular-nums shadow ${
                          idx === 0
                            ? 'bg-gradient-to-br from-[#E8CF99] to-[#D5B16C] text-[#123B32] border-[#FFF7E9] scale-105'
                            : hit
                              ? 'bg-[#1D604B] text-[#FFF7E9] border-[#E8CF99]'
                              : 'bg-[#123B32]/85 text-[#FFF7E9]/90 border-[#D5B16C]/35'
                        }`}
                      >
                        <span className="text-sm leading-none">{entry.number}</span>
                        <span className="text-[8px] opacity-70">#{entry.sequence_no}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => setBoardTab('ticket')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border ${
            boardTab === 'ticket'
              ? 'bg-[#D5B16C] text-[#123B32] border-[#E8CF99]'
              : 'bg-[#0B2620]/70 text-[#FFF7E9]/80 border-[#D5B16C]/25'
          }`}
        >
          My Ticket & Claims
        </button>
        <button
          type="button"
          onClick={() => setBoardTab('board')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold border ${
            boardTab === 'board'
              ? 'bg-[#D5B16C] text-[#123B32] border-[#E8CF99]'
              : 'bg-[#0B2620]/70 text-[#FFF7E9]/80 border-[#D5B16C]/25'
          }`}
        >
          1–90 Board
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className={`lg:col-span-7 space-y-6 ${boardTab === 'board' ? 'hidden lg:block' : ''}`}>
          {playerSession ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div className="text-sm text-[#FFF7E9]/85">
                  Playing as <strong className="text-[#E8CF99]">{playerSession.ticket.player_name}</strong>{' '}
                  <span className="text-xs opacity-65 font-mono">
                    (#{String(playerSession.ticket.slot_number).padStart(2, '0')})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoMark(!autoMark)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    autoMark
                      ? 'bg-[#1D604B] border-[#D5B16C]/60 text-[#FFF7E9]'
                      : 'bg-white/10 border-[#D5B16C]/40 text-[#E8CF99]'
                  }`}
                >
                  {autoMark ? <Sparkles className="w-3.5 h-3.5" /> : <Hand className="w-3.5 h-3.5" />}
                  {autoMark ? 'Auto-Mark: ON' : 'Manual Mark Mode'}
                </button>
              </div>

              <TambolaTicketCard
                grid={playerSession.ticket.grid}
                ticketCode={playerSession.ticket.ticket_code}
                ownerName={playerSession.ticket.player_name}
                department={`Slot #${String(playerSession.ticket.slot_number).padStart(2, '0')} / ${summary?.total_tickets ?? 50}`}
                calledSet={calledSet}
                manualMarks={manualMarks}
                latestNumber={latestNumber}
                autoMark={autoMark}
                interactive={!autoMark}
                onToggleMark={handleToggleMark}
              />

              {claimError && (
                <div className="rounded-2xl bg-red-950/80 border border-red-400/50 px-4 py-3 text-sm text-red-100 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-300" />
                  <span className="flex-1">{claimError}</span>
                  <button type="button" onClick={() => setClaimError(null)}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FFF7E9] mb-3">
                  Claim a Winning Category
                </h2>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {enabledCategories.map((cat) => {
                    const progress = getRuleProgress(
                      playerSession.ticket.grid,
                      calledSet,
                      cat.rule_key
                    );
                    const verifiedCount = cat.verified_count ?? 0;
                    const categoryFull =
                      verifiedCount >= cat.max_winners && !session?.allow_tie_winners;
                    const myStatus = myClaimByCategory.get(cat.id);
                    const canPlay = session?.status === 'live' || session?.status === 'paused';

                    const categoryWinners = (summary?.winners ?? []).filter(
                      (w) => w.category_id === cat.id
                    );

                    return (
                      <div
                        key={cat.id}
                        className={`rounded-2xl p-4 border transition-all ${
                          progress.ready && myStatus !== 'verified' && myStatus !== 'pending' && !categoryFull
                            ? 'bg-gradient-to-br from-[#FFF7E9] to-[#F3E7D1] text-[#123B32] border-[#D5B16C] ring-2 ring-[#D5B16C]/70 shadow-xl'
                            : 'card-pine text-[#FFF7E9]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-xl font-bold leading-tight">{cat.name}</p>
                            {cat.prize_label && (
                              <p
                                className={`text-xs mt-0.5 ${
                                  progress.ready && myStatus !== 'verified' && myStatus !== 'pending' && !categoryFull
                                    ? 'text-[#A62E36] font-semibold'
                                    : 'text-[#E8CF99]'
                                }`}
                              >
                                {cat.prize_label}
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full border ${
                              progress.ready
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : 'bg-white/10 text-[#E8CF99] border-[#D5B16C]/30'
                            }`}
                          >
                            {progress.matched}/{progress.total}
                          </span>
                        </div>

                        {categoryWinners.length > 0 && (
                          <p
                            className={`text-[11px] mt-2 font-medium ${
                              progress.ready && myStatus !== 'verified' && myStatus !== 'pending' && !categoryFull
                                ? 'text-[#123B32]/80'
                                : 'text-[#FFF7E9]/75'
                            }`}
                          >
                            Won by: <strong>{categoryWinners.map((w) => w.winner_name).join(', ')}</strong>
                          </p>
                        )}

                        <div className="mt-3">
                          {myStatus === 'verified' ? (
                            <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-white py-2 text-xs font-bold">
                              <CheckCircle2 className="w-4 h-4" />
                              You Won This Prize!
                            </span>
                          ) : myStatus === 'pending' ? (
                            <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 py-2 text-xs font-bold">
                              Pending Host Review
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canPlay || categoryFull || claimingId === cat.id}
                              onClick={() => handleClaim(cat.id)}
                              className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                                progress.ready && !categoryFull
                                  ? 'btn-festive-red'
                                  : 'bg-white/10 hover:bg-white/15 border border-[#D5B16C]/35 text-[#FFF7E9]'
                              }`}
                            >
                              {claimingId === cat.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trophy className="w-3.5 h-3.5" />
                              )}
                              {categoryFull
                                ? 'Already Claimed'
                                : progress.ready
                                  ? `CLAIM ${cat.short_label.toUpperCase()}!`
                                  : `Claim ${cat.short_label}`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="card-ivory rounded-3xl p-7 sm:p-10 text-center space-y-5">
              <Shuffle className="w-12 h-12 text-[#A62E36] mx-auto" />
              <div>
                <h2 className="font-display text-3xl font-bold text-[#123B32]">
                  Grab a Random Ticket to Play!
                </h2>
                <p className="text-sm text-[#123B32]/80 mt-2 max-w-md mx-auto">
                  No registration needed — grab a unique randomized ticket and enter an optional name to dive straight in!
                </p>
              </div>
              {claimError && (
                <p className="text-sm text-[#A62E36] font-medium">{claimError}</p>
              )}
              <div className="max-w-sm mx-auto space-y-3">
                <input
                  type="text"
                  maxLength={40}
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="Optional display name"
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32] text-center"
                />
                <button
                  type="button"
                  disabled={grabbing || (summary?.available_count ?? 1) === 0}
                  onClick={handleQuickGrab}
                  className="btn-festive-red w-full py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {grabbing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shuffle className="w-4 h-4" />}
                  {(summary?.available_count ?? 1) === 0 ? 'All Tickets Taken' : 'Grab Random Ticket & Play'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className={`lg:col-span-5 space-y-6 ${boardTab === 'ticket' ? 'hidden lg:block' : ''}`}>
          <div className="card-pine rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-2xl font-bold text-[#FFF7E9]">Master 1–90 Board</h2>
              <span className="text-xs text-[#E8CF99] font-semibold">
                {90 - calledNumbers.length} left
              </span>
            </div>
            <NumberBoard90
              calledNumbers={calledNumbers}
              latestNumber={latestNumber}
              ticketNumbers={playerSession ? ticketNumberSet : undefined}
              compact
            />
            {playerSession && (
              <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-3 text-[11px] text-[#FFF7E9]/70">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#1D604B]" /> Called
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#A62E36] border border-[#D5B16C]" /> Called & Mine
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-[#D5B16C]" /> Latest
                </span>
              </div>
            )}
          </div>

          <div className="card-pine rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-2xl font-bold text-[#FFF7E9]">Live Winner Board</h2>
              <Link to="/winners" className="text-xs font-semibold text-[#E8CF99] hover:underline">
                View All →
              </Link>
            </div>
            {summary && summary.winners.length > 0 ? (
              <div className="space-y-2.5">
                {summary.winners.map((w) => (
                  <div
                    key={w.claim_id}
                    className="rounded-xl bg-[#0B2620]/80 border border-[#D5B16C]/30 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#D5B16C] font-bold">
                        {w.category_name}
                      </p>
                      <p className="text-sm font-semibold text-[#FFF7E9] truncate">{w.winner_name}</p>
                      <p className="text-[11px] text-[#FFF7E9]/65 font-mono truncate">{w.ticket_code}</p>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-[#A62E36] text-[#FFF7E9]">
                      #{w.winning_number ?? '—'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#FFF7E9]/65 py-4 text-center">
                Winners will appear here in real time once verified claims are submitted.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Claim Validation Result Modal */}
      <AnimatePresence>
        {claimResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setClaimResult(null)}
          >
            <motion.div
              initial={reducedMotion ? false : { scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="card-ivory rounded-3xl p-7 max-w-md w-full text-center relative"
            >
              <button
                type="button"
                onClick={() => setClaimResult(null)}
                className="absolute top-4 right-4 text-[#123B32]/50 hover:text-[#123B32]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              {claimResult.status === 'verified' ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center mx-auto mb-4">
                    <Trophy className="w-9 h-9 text-emerald-700" />
                  </div>
                  <h3 className="font-display text-4xl font-bold text-[#123B32]">Congratulations!</h3>
                  <p className="text-sm font-semibold text-[#A62E36] mt-1">
                    Verified Winner — {claimResult.category_name}
                  </p>
                  <p className="text-xs text-[#123B32]/75 mt-2">{claimResult.reason}</p>
                  {claimResult.prize_label && (
                    <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
                      <p className="text-[11px] uppercase tracking-wider text-emerald-800 font-semibold">
                        Award
                      </p>
                      <p className="font-bold text-emerald-950">{claimResult.prize_label}</p>
                    </div>
                  )}
                </>
              ) : claimResult.status === 'pending' ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-amber-100 border-2 border-amber-400 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-9 h-9 text-amber-700" />
                  </div>
                  <h3 className="font-display text-3xl font-bold text-[#123B32]">Claim Submitted!</h3>
                  <p className="text-sm text-[#123B32]/80 mt-2">{claimResult.reason}</p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-100 border-2 border-[#A62E36] flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-9 h-9 text-[#A62E36]" />
                  </div>
                  <h3 className="font-display text-3xl font-bold text-[#123B32]">Not Valid Yet</h3>
                  <p className="text-sm text-[#A62E36] font-medium mt-2">{claimResult.reason}</p>
                  <p className="text-xs text-[#123B32]/70 mt-2">
                    Keep watching the live calls and claim again once all required numbers are called!
                  </p>
                </>
              )}

              <button
                type="button"
                onClick={() => setClaimResult(null)}
                className="btn-gold mt-6 w-full py-3 rounded-xl text-sm font-bold"
              >
                Continue Playing
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
