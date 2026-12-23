import { Link } from 'react-router-dom';
import { Database, ShieldCheck } from 'lucide-react';
import { tambolaService } from '../services/tambolaService';

export function Footer() {
  return (
    <footer className="no-print mt-16 ribbon-top-border bg-gradient-to-b from-[#172823]/90 to-[#241115]/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
              Annual Holiday Celebration • Mumbai
            </p>
            <p className="font-display text-2xl text-[#FFF7E9] mt-1">
              Mega Christmas Tambola 2026
            </p>
            <p className="text-sm text-[#FFF7E9]/70 mt-1">
              50 unique randomized tickets — no registration needed. Just grab a ticket and play!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-[#FFF7E9]/80">
            <Link to="/ticket" className="hover:text-[#E8CF99] transition-colors">
              My Ticket
            </Link>
            <Link to="/game" className="hover:text-[#E8CF99] transition-colors">
              Live Game
            </Link>
            <Link to="/winners" className="hover:text-[#E8CF99] transition-colors">
              Winners
            </Link>
            <Link to="/rules" className="hover:text-[#E8CF99] transition-colors">
              Rules
            </Link>
            <Link to="/admin/login" className="hover:text-[#E8CF99] transition-colors">
              Admin / Host
            </Link>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#FFF7E9]/60">
          <p>© 2026 Mega Christmas Tambola. Designed for internal holiday celebrations.</p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-[#D5B16C]/25 text-[#E8CF99]">
              <Database className="w-3.5 h-3.5" />
              {tambolaService.isSupabaseMode
                ? 'Supabase Live Backend Connected'
                : 'Local Preview Mode (Multi-Tab Realtime)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D5B16C]" />
              Role-Protected Controls
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
