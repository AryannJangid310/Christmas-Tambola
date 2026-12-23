import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Play,
  Printer,
  Save,
  Shuffle,
  Ticket,
} from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import { TambolaTicketCard } from '../components/TambolaTicketCard';
import { ClaimStatusBadge } from '../components/StatusBadge';

export function MyTicketPage() {
  const {
    summary,
    playerSession,
    grabRandomTicket,
    updatePlayerName,
    findTicketByCode,
    pushToast,
  } = useTambola();

  const [displayName, setDisplayName] = useState('');
  const [ticketQuery, setTicketQuery] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGrab = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await grabRandomTicket(displayName);
      pushToast({
        tone: 'success',
        title: `Got Ticket #${String(data.ticket.slot_number).padStart(2, '0')}!`,
        description: 'Your unique randomized Tambola ticket is ready to play.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grab a ticket.');
    } finally {
      setBusy(false);
    }
  };

  const handleFindByCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await findTicketByCode(ticketQuery);
      pushToast({
        tone: 'success',
        title: `Loaded Ticket #${String(data.ticket.slot_number).padStart(2, '0')}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ticket not found.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async () => {
    if (!playerSession) return;
    setBusy(true);
    try {
      await updatePlayerName(nameDraft);
      setEditingName(false);
      pushToast({ tone: 'success', title: 'Display name updated!' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update name.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!playerSession) return;
    try {
      await navigator.clipboard.writeText(playerSession.ticket.ticket_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast({ tone: 'warning', title: 'Copy failed', description: 'Select the ticket ID manually.' });
    }
  };

  // No ticket on this device yet -> Instant one-click random ticket picker!
  if (!playerSession) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#A62E36]/80 border border-[#D5B16C]/70 flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Shuffle className="w-7 h-7 text-[#E8CF99]" />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#FFF7E9]">
            Grab Your Random Ticket
          </h1>
          <p className="text-sm text-[#FFF7E9]/80 mt-2">
            No registration required — tap below to receive a unique randomized Tambola ticket!
          </p>
        </div>

        <div className="card-ivory rounded-3xl p-6 sm:p-8 space-y-6">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-[#A62E36] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleGrab} className="space-y-4">
            <div>
              <label htmlFor="player-name" className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1.5">
                Your Name <span className="font-normal normal-case text-[#123B32]/55">(optional — shown on Winner Board)</span>
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Rohan (or leave blank for Player #XX)"
                className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-3 text-sm text-[#123B32] focus:border-[#1D604B] focus:outline-none focus:ring-2 focus:ring-[#D5B16C]/40"
              />
            </div>

            <button
              type="submit"
              disabled={busy || (summary?.available_count ?? 1) === 0}
              className="btn-festive-red w-full py-4 rounded-2xl text-base font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Shuffle className="w-5 h-5" />}
              {(summary?.available_count ?? 1) === 0 ? 'All Tickets Taken' : 'GET MY RANDOM TICKET'}
            </button>
          </form>

          <div className="pt-5 border-t border-[#D5B16C]/45">
            <p className="text-xs font-bold uppercase tracking-wider text-[#123B32]/70 mb-2">
              Already have a Ticket # or Code?
            </p>
            <form onSubmit={handleFindByCode} className="flex gap-2">
              <input
                type="text"
                value={ticketQuery}
                onChange={(e) => setTicketQuery(e.target.value)}
                placeholder="e.g. 12 or MCT-26-0012-..."
                className="flex-1 rounded-xl border border-[#123B32]/25 bg-white px-3 py-2 text-xs font-mono text-[#123B32]"
              />
              <button
                type="submit"
                disabled={busy || !ticketQuery.trim()}
                className="btn-gold px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
              >
                Open
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const calledSet = new Set(summary?.called_numbers.map((c) => c.number) ?? []);
  const catMap = new Map(summary?.categories.map((c) => [c.id, c]) ?? []);
  const matchedCount = playerSession.ticket.numbers.filter((n) => calledSet.has(n)).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#D5B16C] font-semibold">
            Ticket #{String(playerSession.ticket.slot_number).padStart(2, '0')} of {summary?.total_tickets ?? 50}
          </p>
          {editingName ? (
            <div className="flex items-center gap-2 mt-1">
              <input
                type="text"
                maxLength={40}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Your display name"
                className="rounded-xl border border-[#D5B16C] bg-white px-3 py-1.5 text-sm text-[#123B32]"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveName}
                className="btn-gold px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FFF7E9]">
                {playerSession.ticket.player_name}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(playerSession.ticket.player_name);
                  setEditingName(true);
                }}
                className="text-xs text-[#E8CF99] underline underline-offset-4 hover:text-[#FFF7E9]"
              >
                Edit name
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[#D5B16C]/35 text-xs font-semibold"
          >
            {copied ? <Check className="w-4 h-4 text-[#E8CF99]" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Code'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[#D5B16C]/35 text-xs font-semibold"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <TambolaTicketCard
        grid={playerSession.ticket.grid}
        ticketCode={playerSession.ticket.ticket_code}
        ownerName={playerSession.ticket.player_name}
        department={`Slot #${String(playerSession.ticket.slot_number).padStart(2, '0')} / ${summary?.total_tickets ?? 50}`}
        calledSet={calledSet}
        latestNumber={summary?.session.current_number ?? null}
      />

      {/* Ticket Stats */}
      <div className="no-print mt-6 grid sm:grid-cols-3 gap-4">
        <div className="card-pine rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#D5B16C]">Ticket Slot</p>
          <p className="font-mono font-bold text-2xl text-[#FFF7E9] mt-0.5 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-[#E8CF99]" />
            #{String(playerSession.ticket.slot_number).padStart(2, '0')}
          </p>
          <p className="text-xs text-[#FFF7E9]/60 mt-0.5 font-mono">{playerSession.ticket.ticket_code}</p>
        </div>
        <div className="card-pine rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#D5B16C]">Numbers Matched</p>
          <p className="font-display font-bold text-3xl text-[#E8CF99] mt-0.5 tabular-nums">
            {matchedCount} / 15
          </p>
          <p className="text-xs text-[#FFF7E9]/60">
            {summary?.session.call_count ?? 0} of 90 called so far
          </p>
        </div>
        <div className="card-crimson rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#E8CF99]">Ready to Play?</p>
            <p className="text-xs text-[#FFF7E9]/85 mt-1">Auto-marking & live voice callouts enabled!</p>
          </div>
          <Link
            to="/game"
            className="btn-gold mt-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold"
          >
            <Play className="w-4 h-4 fill-current" />
            Enter Live Game Room
          </Link>
        </div>
      </div>

      {/* Claim History */}
      {playerSession.my_claims.length > 0 && (
        <div className="no-print mt-8 card-ivory rounded-3xl p-6">
          <h2 className="font-display text-2xl font-bold text-[#123B32] mb-4">
            My Claim History
          </h2>
          <div className="space-y-3">
            {playerSession.my_claims.map((cl) => (
              <div
                key={cl.id}
                className="rounded-2xl bg-white border border-[#D5B16C]/45 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-[#123B32]">
                    {catMap.get(cl.category_id)?.name ?? 'Prize Category'}
                  </p>
                  <p className="text-xs text-[#123B32]/75 mt-0.5">{cl.validation_reason}</p>
                </div>
                <ClaimStatusBadge status={cl.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
