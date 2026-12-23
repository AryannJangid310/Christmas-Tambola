import { NavLink } from 'react-router-dom';
import { BookOpen, Home, Play, Ticket, Trophy } from 'lucide-react';
import { useTambola } from '../context/TambolaContext';

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/ticket', label: 'Ticket', icon: Ticket, end: false },
  { to: '/game', label: 'Play', icon: Play, end: false },
  { to: '/winners', label: 'Winners', icon: Trophy, end: false },
  { to: '/rules', label: 'Rules', icon: BookOpen, end: false },
];

export function MobileBottomNav() {
  const { summary } = useTambola();
  const isLive = summary?.session.status === 'live';

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B2620]/96 backdrop-blur-md border-t border-[#D5B16C]/35 pb-safe shadow-[0_-8px_30px_rgba(0,0,0,0.45)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {MOBILE_TABS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 rounded-xl my-1.5 mx-0.5 text-[10px] font-semibold transition-colors ${
                isActive
                  ? 'bg-[#A62E36] text-[#FFF7E9] border border-[#D5B16C]/50 shadow-sm'
                  : 'text-[#FFF7E9]/70 hover:text-[#E8CF99]'
              }`
            }
          >
            <div className="relative">
              <item.icon className="w-5 h-5" />
              {item.to === '/game' && isLive && (
                <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#E8CF99] animate-pulse" />
              )}
            </div>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
