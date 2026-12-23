import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ShieldAlert, Ticket } from 'lucide-react';
import { TambolaTicketCard } from '../components/TambolaTicketCard';
import type { TambolaGrid } from '../types/tambola';

const EXAMPLE_GRID: TambolaGrid = [
  [3, null, 24, null, 45, null, 61, null, 82],
  [null, 14, null, 33, null, 52, 68, 74, null],
  [7, null, 29, null, 48, 59, null, null, 90],
];

const PATTERN_GUIDES = [
  {
    name: 'Early Five (Jaldi 5)',
    desc: 'The first player whose ticket has any 5 called numbers anywhere on the grid.',
    highlights: new Set([3, 45, 14, 68, 29]),
  },
  {
    name: 'Top Line',
    desc: 'All 5 numbers appearing in the first (top) row.',
    highlights: new Set([3, 24, 45, 61, 82]),
  },
  {
    name: 'Middle Line',
    desc: 'All 5 numbers appearing in the second (middle) row.',
    highlights: new Set([14, 33, 52, 68, 74]),
  },
  {
    name: 'Bottom Line',
    desc: 'All 5 numbers appearing in the third (bottom) row.',
    highlights: new Set([7, 29, 48, 59, 90]),
  },
  {
    name: 'Full House (Bumper)',
    desc: 'Every single one of the 15 numbers on your digital Tambola ticket.',
    highlights: new Set([3, 24, 45, 61, 82, 14, 33, 52, 68, 74, 7, 29, 48, 59, 90]),
  },
];

export function RulesPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
          Participant Guide
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#FFF7E9] mt-2">
          Game Rules & Winning Patterns
        </h1>
        <p className="text-sm sm:text-base text-[#FFF7E9]/80 mt-2">
          Everything you need to know to play Mega Christmas Tambola 2026 smoothly and fairly.
        </p>
      </div>

      {/* Quick overview */}
      <div className="grid md:grid-cols-3 gap-5 mb-12">
        {[
          {
            icon: Ticket,
            title: '50 Unique Randomized Tickets',
            text: 'No registration needed! Each player grabs one of 50 cryptographically shuffled, unique 3×9 tickets (15 numbers, 5 per row) across bands 1–9 through 80–90.',
          },
          {
            icon: CheckCircle2,
            title: 'Auto-Mark & Manual Mode',
            text: 'During the live game, called numbers appear automatically on your screen and are marked by default. Traditional players may toggle manual marking anytime.',
          },
          {
            icon: ShieldAlert,
            title: 'Automated Verification',
            text: 'When you press Claim, the backend immediately checks your ticket against the official draw log. Premature claims are automatically rejected with clear feedback.',
          },
        ].map((card) => (
          <div key={card.title} className="card-pine rounded-3xl p-6">
            <card.icon className="w-8 h-8 text-[#E8CF99] mb-3" />
            <h2 className="font-display text-2xl font-bold text-[#FFF7E9]">{card.title}</h2>
            <p className="text-sm text-[#FFF7E9]/75 mt-2 leading-relaxed">{card.text}</p>
          </div>
        ))}
      </div>

      {/* Winning patterns with visual ticket highlights */}
      <div className="mb-12">
        <div className="flex items-center gap-2.5 mb-6">
          <BookOpen className="w-6 h-6 text-[#D5B16C]" />
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFF7E9]">
            The Five Winning Categories
          </h2>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {PATTERN_GUIDES.map((pat, idx) => (
            <div key={pat.name} className="card-pine rounded-3xl p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-[#D5B16C] font-bold">
                    Category 0{idx + 1}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#FFF7E9]">{pat.name}</h3>
                  <p className="text-xs sm:text-sm text-[#FFF7E9]/80 mt-1">{pat.desc}</p>
                </div>
              </div>
              <TambolaTicketCard
                grid={EXAMPLE_GRID}
                ticketCode={`EXAMPLE-0${idx + 1}`}
                compact
                highlightNumbers={pat.highlights}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Quick action buttons */}
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link to="/ticket" className="btn-gold px-6 py-3 rounded-xl text-sm font-bold">
          Get My Random Ticket
        </Link>
        <Link
          to="/game"
          className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-[#D5B16C]/35 text-sm font-semibold text-[#FFF7E9]"
        >
          Go to Live Game
        </Link>
      </div>
    </div>
  );
}
