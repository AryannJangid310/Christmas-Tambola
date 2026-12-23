import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import { tambolaService } from '../services/tambolaService';
import { NUMBER_NICKNAMES } from '../lib/constants';
import { playNumberChime, speakNumber } from '../lib/audio';
import { OrnamentBadge } from '../components/FestiveArt';
import { GameStatusBadge } from '../components/StatusBadge';
import { NumberBoard90 } from '../components/NumberBoard90';
import type { ClaimAdminRecord, GameStatus } from '../types/tambola';

export function HostControlRoomPage() {
  const {
    summary,
    staffUser,
    refreshSummary,
    soundMuted,
    setSoundMuted,
    speechEnabled,
    setSpeechEnabled,
    bgMusicEnabled,
    setBgMusicEnabled,
    reducedMotion,
    pushToast,
  } = useTambola();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [autoCall, setAutoCall] = useState(false);
  const [autoIntervalSec, setAutoIntervalSec] = useState(8);
  const [stageMode, setStageMode] = useState(false);
  const [pendingClaims, setPendingClaims] = useState<ClaimAdminRecord[]>([]);
  const timerRef = useRef<number | null>(null);

  const session = summary?.session;
  const calledList = summary?.called_numbers ?? [];
  const calledNumbers = useMemo(() => calledList.map((c) => c.number), [calledList]);
  const recent = useMemo(
    () => [...calledList].sort((a, b) => b.sequence_no - a.sequence_no).slice(0, 8),
    [calledList]
  );

  const loadPendingClaims = useCallback(async () => {
    try {
      const claims = await tambolaService.getAdminClaims();
      setPendingClaims(claims.filter((c) => c.status === 'pending'));
    } catch {
      // Ignore quietly for host polling
    }
  }, []);

  useEffect(() => {
    void loadPendingClaims();
  }, [summary, loadPendingClaims]);

  const handleSetStatus = async (status: GameStatus) => {
    setError(null);
    setBusy(true);
    try {
      await tambolaService.setGameStatus(status);
      if (status !== 'live') setAutoCall(false);
      await refreshSummary();
      pushToast({ tone: 'info', title: `Game status set to ${status.toUpperCase()}` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCallNext = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      const entry = await tambolaService.callNextNumber();
      playNumberChime(soundMuted);
      speakNumber(entry.number, speechEnabled);
      await refreshSummary();
    } catch (err) {
      setAutoCall(false);
      setError(err instanceof Error ? err.message : 'Could not draw next number.');
    } finally {
      setBusy(false);
    }
  }, [soundMuted, speechEnabled, refreshSummary]);

  const handleCallSpecific = async (num: number) => {
    setError(null);
    setBusy(true);
    try {
      const entry = await tambolaService.callSpecificNumber(num);
      playNumberChime(soundMuted);
      speakNumber(entry.number, speechEnabled);
      await refreshSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not call number ${num}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleUndo = async () => {
    if (!window.confirm('Undo the last called number? (Blocked if a verified winner claimed on this draw.)')) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await tambolaService.undoLastNumber();
      await refreshSummary();
      pushToast({ tone: 'warning', title: 'Last number undone' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to undo.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestartGame = async () => {
    if (!window.confirm('Restart the game? This clears all called numbers and claims while keeping everyone’s tickets.')) {
      return;
    }
    setError(null);
    setAutoCall(false);
    setBusy(true);
    try {
      await tambolaService.resetGame(false);
      await Promise.all([refreshSummary(), loadPendingClaims()]);
      pushToast({ tone: 'info', title: 'Game restarted! Ready to call #1.' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restart game.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewPending = async (claimId: string, decision: 'verified' | 'rejected') => {
    try {
      await tambolaService.reviewClaim(claimId, decision, `Reviewed by host ${staffUser?.full_name ?? ''}`);
      await Promise.all([refreshSummary(), loadPendingClaims()]);
      pushToast({
        tone: decision === 'verified' ? 'success' : 'warning',
        title: decision === 'verified' ? 'Winner Approved!' : 'Claim Rejected',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.');
    }
  };

  // Auto-call interval
  useEffect(() => {
    if (autoCall && session?.status === 'live' && calledNumbers.length < 90) {
      timerRef.current = window.setInterval(() => {
        void handleCallNext();
      }, autoIntervalSec * 1000);
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [autoCall, autoIntervalSec, session?.status, calledNumbers.length, handleCallNext]);

  const currentNumber = session?.current_number ?? null;
  const nickname = currentNumber ? NUMBER_NICKNAMES[currentNumber] : null;

  return (
    <div
      className={`${
        stageMode
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[#0B2620] p-6 sm:p-8'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
            Live Broadcast Console
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#FFF7E9]">
            Host Control Room
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {session && <GameStatusBadge status={session.status} />}
          <button
            type="button"
            onClick={() => setBgMusicEnabled(!bgMusicEnabled)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
              bgMusicEnabled
                ? 'bg-[#A62E36] text-[#FFF7E9] border-[#D5B16C]'
                : 'bg-white/8 text-[#FFF7E9] border-[#D5B16C]/30'
            }`}
          >
            <Music className="w-4 h-4" />
            {bgMusicEnabled ? 'BG Music: ON' : 'BG Music'}
          </button>
          <button
            type="button"
            onClick={() => setSoundMuted(!soundMuted)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 border border-[#D5B16C]/30 text-xs font-semibold"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            Chime
          </button>
          <button
            type="button"
            onClick={() => setSpeechEnabled(!speechEnabled)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
              speechEnabled
                ? 'bg-[#D5B16C] text-[#123B32] border-[#E8CF99]'
                : 'bg-white/8 text-[#FFF7E9] border-[#D5B16C]/30'
            }`}
          >
            {speechEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            Voice Caller
          </button>
          <button
            type="button"
            onClick={() => setStageMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-[#D5B16C]/30 text-xs font-semibold"
          >
            {stageMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            {stageMode ? 'Exit Stage' : 'Projector Mode'}
          </button>
          {staffUser?.role === 'admin' && !stageMode && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D5B16C]/20 border border-[#D5B16C]/45 text-xs font-semibold text-[#E8CF99]"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl bg-red-950/80 border border-red-400/50 px-4 py-3 text-sm text-red-100 flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-300" />
          <span>{error}</span>
        </div>
      )}

      {/* Pending Claims Review Alert Banner */}
      {pendingClaims.length > 0 && (
        <div className="mb-6 card-ivory rounded-3xl p-5 border-2 border-[#A62E36]">
          <div className="flex items-center gap-2 text-[#A62E36] font-bold text-sm uppercase tracking-wider mb-3">
            <Sparkles className="w-4 h-4" />
            {pendingClaims.length} Pending Claim(s) Waiting for Confirmation
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingClaims.map((cl) => (
              <div key={cl.id} className="rounded-2xl bg-white border border-[#D5B16C]/60 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#A62E36] font-bold">
                  {cl.category_name}
                </p>
                <p className="font-bold text-[#123B32]">{cl.player_name}</p>
                <p className="text-xs text-[#123B32]/70 font-mono">Ticket #{String(cl.slot_number).padStart(2, '0')} • {cl.ticket_code}</p>
                <p className="text-[11px] text-emerald-800 mt-1">{cl.validation_reason}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleReviewPending(cl.id, 'verified')}
                    className="flex-1 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold"
                  >
                    Approve Winner
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewPending(cl.id, 'rejected')}
                    className="flex-1 py-1.5 rounded-lg bg-red-100 text-[#A62E36] text-xs font-bold"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Stage: Big Call Ornament + Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="card-crimson rounded-3xl p-6 sm:p-8 text-center">
            <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold mb-4">
              Draw #{session?.call_count ?? 0} of 90
            </p>

            <AnimatePresence mode="wait">
              <motion.div
                key={`host-${currentNumber ?? 'none'}`}
                initial={reducedMotion ? false : { scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 250, damping: 18 }}
                className="flex justify-center"
              >
                <OrnamentBadge
                  number={currentNumber}
                  size={stageMode ? 'xl' : 'lg'}
                  variant={session?.status === 'live' ? 'red' : 'gold'}
                />
              </motion.div>
            </AnimatePresence>

            <p className="font-display text-3xl font-bold text-[#FFF7E9] mt-5 min-h-[2.5rem]">
              {currentNumber ? nickname || `Number ${currentNumber}` : 'Ready to Begin!'}
            </p>

            {/* Primary Draw Button */}
            <button
              type="button"
              disabled={busy || session?.status !== 'live' || calledNumbers.length >= 90}
              onClick={handleCallNext}
              className="btn-gold mt-6 w-full py-4 rounded-2xl text-base sm:text-lg font-extrabold tracking-wide disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {calledNumbers.length >= 90 ? 'ALL 90 NUMBERS CALLED' : 'CALL NEXT NUMBER'}
            </button>

            {/* Game Lifecycle Controls */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={busy || session?.status === 'live'}
                onClick={() => handleSetStatus('live')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {session?.status === 'paused' ? 'Resume' : 'Start'}
              </button>
              <button
                type="button"
                disabled={busy || session?.status !== 'live'}
                onClick={() => handleSetStatus('paused')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold disabled:opacity-40"
              >
                <Pause className="w-3.5 h-3.5" />
                Pause
              </button>
              <button
                type="button"
                disabled={busy || session?.status === 'completed'}
                onClick={() => handleSetStatus('completed')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#A62E36] hover:bg-[#BA3941] text-white text-xs font-bold disabled:opacity-40"
              >
                <Square className="w-3.5 h-3.5" />
                End
              </button>
              <button
                type="button"
                disabled={busy || calledNumbers.length === 0}
                onClick={handleUndo}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFF7E9] text-xs font-bold disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleRestartGame}
              className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-[#D5B16C]/35 text-[#E8CF99] text-xs font-bold disabled:opacity-40 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart Game (Keep Tickets)
            </button>

            {/* Auto-Call Controls */}
            <div className="mt-5 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#FFF7E9]/80">
                <Timer className="w-4 h-4 text-[#D5B16C]" />
                <span>Auto-Call every</span>
                <select
                  value={autoIntervalSec}
                  onChange={(e) => setAutoIntervalSec(Number(e.target.value))}
                  className="rounded-lg bg-[#0B2620] border border-[#D5B16C]/35 px-2 py-1 text-xs text-[#FFF7E9]"
                >
                  {[5, 8, 10, 12, 15, 20].map((s) => (
                    <option key={s} value={s}>{s}s</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={session?.status !== 'live' || calledNumbers.length >= 90}
                onClick={() => setAutoCall((v) => !v)}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold border disabled:opacity-40 ${
                  autoCall
                    ? 'bg-[#A62E36] border-[#E8CF99] text-[#FFF7E9]'
                    : 'bg-white/10 border-[#D5B16C]/35 text-[#E8CF99]'
                }`}
              >
                {autoCall ? 'Stop Auto-Call' : 'Start Auto-Call'}
              </button>
            </div>
          </div>

          {/* Recent Call History */}
          <div className="card-pine rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-2xl font-bold text-[#FFF7E9]">Recent Calls</h2>
              <span className="text-xs text-[#D5B16C]">{90 - calledNumbers.length} remaining</span>
            </div>
            {recent.length === 0 ? (
              <p className="text-sm text-[#FFF7E9]/60">No draws yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recent.map((entry, idx) => (
                  <div
                    key={entry.sequence_no}
                    className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center font-bold tabular-nums ${
                      idx === 0
                        ? 'bg-[#D5B16C] text-[#123B32] border-[#FFF7E9]'
                        : 'bg-[#0B2620] text-[#FFF7E9] border-[#D5B16C]/35'
                    }`}
                  >
                    <span className="text-sm leading-none">{entry.number}</span>
                    <span className="text-[8px] opacity-70">#{entry.sequence_no}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: 1-90 Board (with manual hybrid click mode) + Winners */}
        <div className="lg:col-span-7 space-y-5">
          <div className="card-pine rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FFF7E9]">
                  1–90 Calling Board
                </h2>
                <p className="text-xs text-[#FFF7E9]/65">
                  {manualMode
                    ? 'Manual Mode ON: click any uncalled number to draw it (great for physical ball drums).'
                    : 'Turn on Manual Mode to call specific numbers directly from the board.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  manualMode
                    ? 'bg-[#D5B16C] text-[#123B32] border-[#E8CF99]'
                    : 'bg-white/8 text-[#E8CF99] border-[#D5B16C]/35'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {manualMode ? 'Manual Pick: ON' : 'Enable Manual Pick'}
              </button>
            </div>

            <NumberBoard90
              calledNumbers={calledNumbers}
              latestNumber={currentNumber}
              selectable={manualMode && session?.status === 'live' && !busy}
              onSelectNumber={handleCallSpecific}
            />
          </div>

          <div className="card-pine rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E8CF99]" />
                <h2 className="font-display text-2xl font-bold text-[#FFF7E9]">
                  Verified Winners ({summary?.winners.length ?? 0})
                </h2>
              </div>
              <Link to="/winners" className="text-xs font-semibold text-[#E8CF99] hover:underline">
                Open Winner Board →
              </Link>
            </div>
            {summary && summary.winners.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {summary.winners.map((w) => (
                  <div
                    key={w.claim_id}
                    className="rounded-2xl bg-[#0B2620]/85 border border-[#D5B16C]/35 p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#D5B16C] font-bold">
                        {w.category_name}
                      </p>
                      <p className="font-semibold text-sm text-[#FFF7E9] truncate">{w.winner_name}</p>
                      <p className="text-[11px] text-[#FFF7E9]/65 font-mono truncate">{w.ticket_code}</p>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#FFF7E9]/65">
                No winners announced yet. Winning alerts will appear immediately when claims validate.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
