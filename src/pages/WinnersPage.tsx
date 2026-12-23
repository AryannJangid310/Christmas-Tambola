import { Download, Gift, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTambola } from '../context/TambolaContext';
import { GiftBoxIllustration } from '../components/FestiveArt';
import { fireWinnerConfetti } from '../lib/confetti';
import { downloadCsv } from '../lib/csv';

export function WinnersPage() {
  const { summary, reducedMotion } = useTambola();
  const categories = (summary?.categories ?? []).filter((c) => c.is_enabled);
  const winners = summary?.winners ?? [];

  const handleExport = () => {
    downloadCsv(
      'mega-christmas-tambola-2026-winners.csv',
      ['Category', 'Winner Name', 'Ticket Slot', 'Ticket Code', 'Winning Number', 'Call #', 'Claimed At'],
      winners.map((w) => [
        w.category_name,
        w.winner_name,
        w.slot_number,
        w.ticket_code,
        w.winning_number ?? '',
        w.claimed_at_sequence,
        w.claimed_at,
      ])
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
            Hall of Celebration
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#FFF7E9] mt-2">
            Official Winner Board
          </h1>
          <p className="text-sm sm:text-base text-[#FFF7E9]/80 mt-2 max-w-xl">
            Every winning ticket below has been verified automatically against the live draw sequence.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {winners.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => fireWinnerConfetti(reducedMotion)}
                className="btn-festive-red inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold"
              >
                <Sparkles className="w-4 h-4" />
                Celebrate!
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="btn-gold inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const catWinners = winners.filter((w) => w.category_id === cat.id);
          return (
            <div
              key={cat.id}
              className={`rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden ${
                catWinners.length > 0
                  ? 'card-ivory border-2 border-[#D5B16C]'
                  : 'card-pine border border-[#A62E36]/45'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className={`text-[10px] uppercase tracking-[0.2em] font-bold ${
                        catWinners.length > 0 ? 'text-[#A62E36]' : 'text-[#D5B16C]'
                      }`}
                    >
                      Category #{cat.display_order}
                    </p>
                    <h2
                      className={`font-display text-3xl font-bold mt-0.5 ${
                        catWinners.length > 0 ? 'text-[#123B32]' : 'text-[#FFF7E9]'
                      }`}
                    >
                      {cat.name}
                    </h2>
                  </div>
                  {catWinners.length > 0 ? (
                    <Trophy className="w-8 h-8 text-[#D5B16C] shrink-0" />
                  ) : (
                    <Gift className="w-7 h-7 text-[#D5B16C]/50 shrink-0" />
                  )}
                </div>

                {cat.prize_label && (
                  <p
                    className={`text-xs font-semibold mt-1.5 ${
                      catWinners.length > 0 ? 'text-[#1D604B]' : 'text-[#E8CF99]'
                    }`}
                  >
                    {cat.prize_label}
                  </p>
                )}

                <div className="mt-5 space-y-3">
                  {catWinners.length > 0 ? (
                    catWinners.map((w) => (
                      <div
                        key={w.claim_id}
                        className="rounded-2xl bg-white border border-[#D5B16C]/55 p-4 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-base text-[#123B32] truncate">
                              {w.winner_name}
                            </p>
                            <p className="text-xs text-[#123B32]/70 font-mono">
                              Ticket #{String(w.slot_number).padStart(2, '0')}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#A62E36] text-[#FFF7E9]">
                            #{w.winning_number ?? '—'}
                          </span>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-[#D5B16C]/30 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#123B32]/70">
                          <span>{w.ticket_code}</span>
                          <span>Call #{w.claimed_at_sequence}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#D5B16C]/35 bg-[#0B2620]/45 px-4 py-8 text-center">
                      <GiftBoxIllustration className="w-12 h-12 mx-auto mb-2 opacity-80" />
                      <p className="text-sm font-medium text-[#FFF7E9]/75">Awaiting Winner</p>
                      <p className="text-xs text-[#FFF7E9]/50 mt-0.5">
                        Claim live as soon as your pattern completes!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {winners.length === 0 && (
        <div className="mt-10 text-center">
          <Link to="/game" className="btn-gold inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold">
            Head to Live Game Room
          </Link>
        </div>
      )}
    </div>
  );
}
