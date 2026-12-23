import { motion } from 'framer-motion';
import { Check, Sparkles } from 'lucide-react';
import type { TambolaGrid } from '../types/tambola';

interface TambolaTicketCardProps {
  grid: TambolaGrid;
  ticketCode: string;
  ownerName?: string;
  department?: string;
  calledSet?: Set<number>;
  manualMarks?: Set<number>;
  latestNumber?: number | null;
  autoMark?: boolean;
  interactive?: boolean;
  compact?: boolean;
  highlightNumbers?: Set<number>;
  onToggleMark?: (num: number) => void;
  className?: string;
}

export function TambolaTicketCard({
  grid,
  ticketCode,
  ownerName,
  department,
  calledSet,
  manualMarks,
  latestNumber = null,
  autoMark = true,
  interactive = false,
  compact = false,
  highlightNumbers,
  onToggleMark,
  className = '',
}: TambolaTicketCardProps) {
  const rowLabels = ['TOP', 'MID', 'BOT'];

  return (
    <div
      className={`print-ticket-only card-ivory rounded-3xl overflow-hidden border-2 border-[#D5B16C]/70 ${className}`}
    >
      {/* Ticket Header */}
      <div
        className={`bg-gradient-to-r from-[#123B32] via-[#8E252C] to-[#A62E36] text-[#FFF7E9] flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#D5B16C] ${
          compact ? 'px-4 py-2.5' : 'px-5 sm:px-6 py-4'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Sparkles className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} text-[#E8CF99]`} />
          <div>
            <p className={`uppercase tracking-[0.2em] text-[#E8CF99] font-semibold ${compact ? 'text-[9px]' : 'text-[10px]'}`}>
              Mega Christmas Tambola 2026
            </p>
            {ownerName && (
              <p className={`font-semibold text-[#FFF7E9] leading-tight ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
                {ownerName}
                {department && (
                  <span className="font-normal text-[#FFF7E9]/75"> • {department}</span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-widest text-[#D5B16C]">Ticket ID</p>
          <p className={`font-mono font-bold text-[#FFF7E9] tracking-wide ${compact ? 'text-xs' : 'text-sm'}`}>
            {ticketCode}
          </p>
        </div>
      </div>

      {/* Column Range Hints — fits cleanly on 360px phones without horizontal scrolling */}
      <div className={`${compact ? 'p-2 sm:p-3' : 'p-2 sm:p-5'}`}>
        <div className="w-full">
          <div className="grid grid-cols-9 gap-0.5 sm:gap-1.5 mb-1 sm:mb-1.5 px-0.5">
            {['1–9', '10s', '20s', '30s', '40s', '50s', '60s', '70s', '80+'].map(
              (band) => (
                <div
                  key={band}
                  className="text-center text-[8px] sm:text-[10px] font-semibold tracking-tight sm:tracking-wide text-[#123B32]/55"
                >
                  {band}
                </div>
              )
            )}
          </div>

          {/* 3 x 9 Ticket Matrix */}
          <div className="space-y-1 sm:space-y-2 rounded-xl sm:rounded-2xl bg-[#F3E7D1]/70 p-1 sm:p-2 border border-[#D5B16C]/50">
            {grid.map((row, rowIdx) => (
              <div key={rowIdx} className="grid grid-cols-9 gap-1 sm:gap-2 relative">
                {row.map((cell, colIdx) => {
                  if (cell === null) {
                    return (
                      <div
                        key={`${rowIdx}-${colIdx}`}
                        className={`${
                          compact ? 'h-8 sm:h-10' : 'h-11 sm:h-16'
                        } rounded-md sm:rounded-xl bg-[#E8DAC0]/55 border border-dashed border-[#D5B16C]/35 flex items-center justify-center`}
                        aria-hidden="true"
                      >
                        <span className="text-[#D5B16C]/45 text-[9px] sm:text-xs select-none">✦</span>
                      </div>
                    );
                  }

                  const isCalled = calledSet?.has(cell) ?? false;
                  const isManuallyMarked = manualMarks?.has(cell) ?? false;
                  const isMarked = autoMark ? isCalled : isManuallyMarked;
                  const isMissed = !autoMark && isCalled && !isManuallyMarked;
                  const isLatest = latestNumber === cell && isCalled;
                  const isHighlighted = highlightNumbers?.has(cell) ?? false;

                  const baseClasses = compact
                    ? 'h-8 sm:h-10 text-xs sm:text-base rounded-md sm:rounded-lg'
                    : 'h-11 sm:h-16 text-sm sm:text-2xl rounded-lg sm:rounded-xl';

                  let styleClasses =
                    'bg-white text-[#123B32] border-[#D5B16C]/55 shadow-sm hover:border-[#1D604B]';

                  if (isHighlighted) {
                    styleClasses =
                      'bg-gradient-to-br from-[#D5B16C] to-[#E8CF99] text-[#123B32] border-[#B08B46] ring-2 ring-[#A62E36]/45 shadow-md';
                  } else if (isLatest) {
                    styleClasses =
                      'bg-gradient-to-br from-[#A62E36] to-[#7D1E25] text-[#FFF7E9] border-[#E8CF99] ring-4 ring-[#D5B16C]/80 shadow-lg scale-[1.03] z-10';
                  } else if (isMarked) {
                    styleClasses =
                      'bg-gradient-to-br from-[#1D604B] to-[#123B32] text-[#FFF7E9] border-[#D5B16C] shadow-inner';
                  } else if (isMissed) {
                    styleClasses =
                      'bg-amber-50 text-[#A62E36] border-[#A62E36] ring-2 ring-[#A62E36]/40 animate-pulse';
                  }

                  return (
                    <motion.button
                      key={`${rowIdx}-${colIdx}-${cell}`}
                      type="button"
                      disabled={!interactive || !onToggleMark}
                      onClick={() => onToggleMark?.(cell)}
                      whileTap={interactive ? { scale: 0.92 } : undefined}
                      aria-label={`Row ${rowLabels[rowIdx]} number ${cell}${isMarked ? ', marked' : ''}${isCalled ? ', called' : ''}`}
                      className={`relative border-2 font-bold tabular-nums flex items-center justify-center transition-all ${baseClasses} ${styleClasses} ${
                        interactive ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span>{cell}</span>
                      {isMarked && !compact && (
                        <span className="hidden sm:flex absolute top-1 right-1 w-4 h-4 rounded-full bg-[#D5B16C] text-[#123B32] items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                        </span>
                      )}
                      {isMissed && !compact && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#A62E36]" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer legend when in game mode */}
      {calledSet && !compact && (
        <div className="px-5 py-3 bg-[#FFF3DF] border-t border-[#D5B16C]/35 flex flex-wrap items-center justify-between gap-2 text-xs text-[#123B32]/80">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-white border border-[#D5B16C]" /> Uncalled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#1D604B] border border-[#D5B16C]" /> Matched
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#A62E36] border border-[#E8CF99]" /> Latest Call
            </span>
          </div>
          <span className="font-semibold text-[#123B32]">
            15 Numbers • 5 Per Row • Verified Format
          </span>
        </div>
      )}
    </div>
  );
}
