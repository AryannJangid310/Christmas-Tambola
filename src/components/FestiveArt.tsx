export function ChristmasTreeIllustration({ className = 'w-28 h-36' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} fill="none" aria-hidden="true">
      {/* Star */}
      <path
        d="M60 6L63.8 16.4L75 16.8L66.1 23.6L69.2 34L60 28L50.8 34L53.9 23.6L45 16.8L56.2 16.4L60 6Z"
        fill="#E8CF99"
        stroke="#D5B16C"
        strokeWidth="1"
      />
      {/* Trunk */}
      <rect x="51" y="122" width="18" height="22" rx="3" fill="#6D442B" />
      <rect x="44" y="140" width="32" height="5" rx="2.5" fill="#D5B16C" opacity="0.65" />
      {/* Pine tiers */}
      <path d="M60 24L30 62H90L60 24Z" fill="#1D604B" stroke="#D5B16C" strokeWidth="1.2" strokeOpacity="0.6" />
      <path d="M60 44L22 92H98L60 44Z" fill="#17513F" stroke="#D5B16C" strokeWidth="1.2" strokeOpacity="0.6" />
      <path d="M60 68L14 124H106L60 68Z" fill="#114233" stroke="#D5B16C" strokeWidth="1.2" strokeOpacity="0.6" />
      {/* Garland curves */}
      <path d="M36 60Q60 72 84 60" stroke="#D5B16C" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.85" />
      <path d="M27 89Q60 105 93 89" stroke="#D5B16C" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.85" />
      {/* Ornaments */}
      <circle cx="52" cy="52" r="4" fill="#A62E36" />
      <circle cx="68" cy="54" r="3.5" fill="#E8CF99" />
      <circle cx="44" cy="80" r="4.5" fill="#D5B16C" />
      <circle cx="62" cy="86" r="4.5" fill="#A62E36" />
      <circle cx="77" cy="79" r="3.8" fill="#FFF7E9" />
      <circle cx="34" cy="112" r="4.8" fill="#A62E36" />
      <circle cx="54" cy="110" r="4.2" fill="#E8CF99" />
      <circle cx="73" cy="114" r="4.5" fill="#D5B16C" />
      <circle cx="88" cy="108" r="4" fill="#A62E36" />
    </svg>
  );
}

export function GiftBoxIllustration({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
      <rect x="12" y="34" width="56" height="36" rx="5" fill="#A62E36" stroke="#D5B16C" strokeWidth="1.5" />
      <rect x="8" y="24" width="64" height="12" rx="3" fill="#BA3941" stroke="#D5B16C" strokeWidth="1.5" />
      <rect x="35" y="24" width="10" height="46" fill="#D5B16C" />
      <path d="M40 24C34 10 18 12 24 22C27 27 36 24 40 24Z" fill="#E8CF99" stroke="#B08B46" strokeWidth="1" />
      <path d="M40 24C46 10 62 12 56 22C53 27 44 24 40 24Z" fill="#E8CF99" stroke="#B08B46" strokeWidth="1" />
    </svg>
  );
}

export function OrnamentBadge({
  number,
  size = 'lg',
  variant = 'gold',
}: {
  number: number | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'gold' | 'red' | 'emerald';
}) {
  const sizes = {
    sm: 'w-11 h-11 text-lg',
    md: 'w-16 h-16 text-2xl',
    lg: 'w-28 h-28 text-5xl',
    xl: 'w-40 h-40 sm:w-48 sm:h-48 text-7xl sm:text-8xl',
  };
  const fills = {
    gold: 'from-[#F7E5B8] via-[#D5B16C] to-[#9E7A37] text-[#123B32] ring-[#E8CF99]/70',
    red: 'from-[#C8434B] via-[#A62E36] to-[#6E1A20] text-[#FFF7E9] ring-[#D5B16C]/70',
    emerald: 'from-[#2A8064] via-[#1D604B] to-[#0F352A] text-[#FFF7E9] ring-[#D5B16C]/60',
  };

  return (
    <div className="relative inline-flex flex-col items-center select-none">
      {/* Hanging loop & cap */}
      {size !== 'sm' && (
        <div className="flex flex-col items-center -mb-1.5 z-10">
          <div className="w-3.5 h-3.5 rounded-full border-2 border-[#D5B16C]" />
          <div className="w-7 h-2.5 rounded-t-sm bg-gradient-to-r from-[#B08B46] via-[#E8CF99] to-[#B08B46]" />
        </div>
      )}
      <div
        className={`relative rounded-full bg-gradient-to-br ${fills[variant]} ${sizes[size]} font-display font-bold flex items-center justify-center ring-4 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.55)]`}
      >
        {/* Specular shine */}
        <span
          className="absolute top-[14%] left-[18%] w-[28%] h-[22%] rounded-full bg-white/30 blur-[2px] -rotate-25 pointer-events-none"
          aria-hidden="true"
        />
        <span className="relative drop-shadow-sm tabular-nums">{number ?? '—'}</span>
      </div>
    </div>
  );
}

export function FestiveGarland() {
  const bulbs = [
    '#E8CF99', '#A62E36', '#FFF7E9', '#D5B16C', '#A62E36',
    '#E8CF99', '#FFF7E9', '#D5B16C', '#A62E36', '#E8CF99',
    '#FFF7E9', '#D5B16C', '#A62E36', '#E8CF99', '#FFF7E9',
  ];
  return (
    <div
      className="no-print w-full overflow-hidden h-5 flex items-start justify-around pointer-events-none border-t border-[#D5B16C]/35"
      aria-hidden="true"
    >
      {bulbs.map((color, idx) => (
        <span
          key={idx}
          className="garland-bulb block w-2 h-2.5 rounded-full mt-0.5"
          style={{
            backgroundColor: color,
            boxShadow: `0 0 8px 1px ${color}`,
            animationDelay: `${idx * 0.22}s`,
          }}
        />
      ))}
    </div>
  );
}
