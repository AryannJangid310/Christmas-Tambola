import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Menu,
  Mic,
  Mic2,
  MicOff,
  Music,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import { GameStatusBadge } from './StatusBadge';
import { FestiveGarland } from './FestiveArt';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/ticket', label: 'My Ticket' },
  { to: '/game', label: 'Live Game' },
  { to: '/winners', label: 'Winners' },
  { to: '/rules', label: 'Rules' },
];

export function Navbar() {
  const {
    summary,
    reducedMotion,
    setReducedMotion,
    soundMuted,
    setSoundMuted,
    speechEnabled,
    setSpeechEnabled,
    bgMusicEnabled,
    setBgMusicEnabled,
  } = useTambola();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 ribbon-top-border bg-[#0B2620]/92 backdrop-blur-md border-b border-[#A62E36]/45">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#A62E36] to-[#7D1E25] border border-[#D5B16C]/70 flex items-center justify-center shadow-lg">
            <Ticket className="w-5 h-5 text-[#E8CF99] -rotate-12 group-hover:rotate-0 transition-transform" />
          </div>
          <div className="leading-tight">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D5B16C] font-semibold">
              Holiday Gala 2026
            </p>
            <p className="font-display text-lg font-bold text-[#FFF7E9] tracking-wide">
              Christmas Tambola
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#A62E36]/80 text-[#FFF7E9] border border-[#D5B16C]/60 shadow-sm'
                    : 'text-[#FFF7E9]/85 hover:text-[#FFF7E9] hover:bg-[#A62E36]/20 border border-transparent'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {summary && (
            <div className="hidden xl:block">
              <GameStatusBadge status={summary.session.status} />
            </div>
          )}

          <button
            type="button"
            onClick={() => setBgMusicEnabled(!bgMusicEnabled)}
            title={bgMusicEnabled ? 'Pause Christmas background music' : 'Play Christmas background music'}
            aria-label={bgMusicEnabled ? 'Pause Christmas background music' : 'Play Christmas background music'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
              bgMusicEnabled
                ? 'border-[#D5B16C]/70 bg-[#A62E36]/85 text-[#FFF7E9]'
                : 'border-[#D5B16C]/25 text-[#FFF7E9]/80 hover:text-[#E8CF99] hover:bg-white/5'
            }`}
          >
            {bgMusicEnabled ? (
              <span className="flex items-end gap-[2px] h-3.5 w-3.5 justify-center" aria-hidden="true">
                <span className="eq-bar" style={{ animationDelay: '0s' }} />
                <span className="eq-bar" style={{ animationDelay: '0.25s' }} />
                <span className="eq-bar" style={{ animationDelay: '0.5s' }} />
              </span>
            ) : (
              <Music className="w-4 h-4" />
            )}
            <span className="hidden xl:inline">{bgMusicEnabled ? 'Music' : 'Music'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeechEnabled(!speechEnabled)}
            title={speechEnabled ? 'Mute number voice callouts' : 'Enable number voice callouts'}
            aria-label={speechEnabled ? 'Mute number voice callouts' : 'Enable number voice callouts'}
            className={`hidden sm:inline-flex p-2 rounded-xl border transition-colors ${
              speechEnabled
                ? 'border-[#D5B16C]/60 bg-[#D5B16C]/20 text-[#E8CF99]'
                : 'border-[#D5B16C]/25 text-[#FFF7E9]/70 hover:text-[#E8CF99] hover:bg-white/5'
            }`}
          >
            {speechEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSoundMuted(!soundMuted)}
            title={soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}
            aria-label={soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}
            className="p-2 rounded-xl border border-[#D5B16C]/25 text-[#FFF7E9]/80 hover:text-[#E8CF99] hover:bg-white/5 transition-colors"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setReducedMotion(!reducedMotion)}
            title={reducedMotion ? 'Enable festive animations' : 'Reduce animations'}
            aria-label={reducedMotion ? 'Enable festive animations' : 'Reduce animations'}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
              reducedMotion
                ? 'border-[#D5B16C]/60 bg-[#D5B16C]/20 text-[#E8CF99]'
                : 'border-[#D5B16C]/25 text-[#FFF7E9]/80 hover:text-[#E8CF99] hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{reducedMotion ? 'Calm' : 'FX'}</span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5">
            <Link
              to="/host"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#A62E36]/85 hover:bg-[#A62E36] text-[#FFF7E9] text-xs font-semibold border border-[#D5B16C]/40"
            >
              <Mic2 className="w-3.5 h-3.5" />
              Host
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D5B16C]/20 hover:bg-[#D5B16C]/30 text-[#E8CF99] text-xs font-semibold border border-[#D5B16C]/40"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-[#D5B16C]/30 text-[#FFF7E9]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Delicate festive lights line */}
      <FestiveGarland />

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0B2620] border-t border-[#D5B16C]/20 px-4 py-4 space-y-3">
          {summary && (
            <div className="pb-1 flex items-center justify-between">
              <GameStatusBadge status={summary.session.status} />
              <button
                type="button"
                onClick={() => setReducedMotion(!reducedMotion)}
                className="text-xs text-[#E8CF99] underline underline-offset-4"
              >
                {reducedMotion ? 'Enable animations' : 'Reduce animations'}
              </button>
            </div>
          )}
          {/* Mobile Audio Quick Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setBgMusicEnabled(!bgMusicEnabled)}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                bgMusicEnabled
                  ? 'bg-[#A62E36] text-[#FFF7E9] border-[#D5B16C]'
                  : 'bg-white/5 text-[#FFF7E9]/80 border-white/15'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              {bgMusicEnabled ? 'Music: ON' : 'Music: OFF'}
            </button>
            <button
              type="button"
              onClick={() => setSpeechEnabled(!speechEnabled)}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                speechEnabled
                  ? 'bg-[#D5B16C] text-[#123B32] border-[#E8CF99]'
                  : 'bg-white/5 text-[#FFF7E9]/80 border-white/15'
              }`}
            >
              {speechEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              {speechEnabled ? 'Callouts: ON' : 'Callouts: OFF'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3.5 py-2.5 rounded-xl text-sm font-medium text-center border ${
                    isActive
                      ? 'bg-[#D5B16C]/20 text-[#E8CF99] border-[#D5B16C]/40'
                      : 'text-[#FFF7E9]/90 border-white/10 hover:bg-white/5'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="pt-2 border-t border-white/10 flex gap-2">
            <Link
              to="/host"
              onClick={() => setMobileOpen(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#A62E36] text-[#FFF7E9] text-sm font-semibold"
            >
              <Mic2 className="w-4 h-4" />
              Host Room
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#D5B16C] text-[#123B32] text-sm font-semibold"
            >
              <Trophy className="w-4 h-4" />
              Admin
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
