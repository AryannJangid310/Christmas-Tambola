interface NumberBoard90Props {
  calledNumbers: number[];
  latestNumber: number | null;
  ticketNumbers?: Set<number>;
  selectable?: boolean;
  onSelectNumber?: (num: number) => void;
  compact?: boolean;
}

export function NumberBoard90({
  calledNumbers,
  latestNumber,
  ticketNumbers,
  selectable = false,
  onSelectNumber,
  compact = false,
}: NumberBoard90Props) {
  const calledSet = new Set(calledNumbers);

  return (
    <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
      {Array.from({ length: 90 }, (_, i) => i + 1).map((num) => {
        const isCalled = calledSet.has(num);
        const isLatest = latestNumber === num;
        const onTicket = ticketNumbers?.has(num) ?? false;

        let classes =
          'bg-[#0B2620]/65 text-[#FFF7E9]/45 border-white/10';
        if (isLatest) {
          classes =
            'bg-gradient-to-br from-[#E8CF99] to-[#D5B16C] text-[#123B32] border-[#FFF7E9] ring-2 ring-[#E8CF99] font-extrabold scale-105 z-10 shadow-lg';
        } else if (isCalled && onTicket) {
          classes =
            'bg-gradient-to-br from-[#A62E36] to-[#842128] text-[#FFF7E9] border-[#D5B16C] font-bold shadow';
        } else if (isCalled) {
          classes =
            'bg-[#1D604B] text-[#FFF7E9] border-[#D5B16C]/50 font-semibold';
        } else if (onTicket) {
          classes =
            'bg-[#0B2620]/90 text-[#E8CF99] border-[#D5B16C]/45 font-medium';
        }

        const canClick = selectable && !isCalled && Boolean(onSelectNumber);

        return (
          <button
            key={num}
            type="button"
            disabled={!canClick}
            onClick={() => canClick && onSelectNumber?.(num)}
            title={
              isLatest
                ? `Latest called number: ${num}`
                : isCalled
                  ? `Number ${num} (Called)`
                  : canClick
                    ? `Click to call ${num}`
                    : `Number ${num}`
            }
            className={`${
              compact ? 'h-7 text-[11px] sm:h-8 sm:text-xs' : 'h-8 sm:h-10 text-xs sm:text-sm'
            } rounded-lg border flex items-center justify-center tabular-nums transition-all ${classes} ${
              canClick
                ? 'hover:bg-[#D5B16C]/30 hover:text-[#FFF7E9] hover:border-[#D5B16C] cursor-pointer'
                : 'cursor-default'
            }`}
          >
            {num}
          </button>
        );
      })}
    </div>
  );
}
