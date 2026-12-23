import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  Gift,
  LogOut,
  Mic2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Shuffle,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import { useTambola } from '../context/TambolaContext';
import { tambolaService } from '../services/tambolaService';
import { downloadCsv } from '../lib/csv';
import { ClaimStatusBadge, GameStatusBadge } from '../components/StatusBadge';
import { TambolaTicketCard } from '../components/TambolaTicketCard';
import type {
  AuditLogEntry,
  ClaimAdminRecord,
  PrizeCategory,
  SettingsUpdatePayload,
  TicketAdminRecord,
} from '../types/tambola';

type AdminTab = 'settings' | 'prizes' | 'tickets' | 'claims' | 'audit';

export function AdminDashboardPage() {
  const { summary, staffUser, staffLogout, refreshSummary, pushToast } = useTambola();

  const [tab, setTab] = useState<AdminTab>('tickets');
  const [tickets, setTickets] = useState<TicketAdminRecord[]>([]);
  const [claims, setClaims] = useState<ClaimAdminRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CLAIMED' | 'AVAILABLE'>('ALL');
  const [viewingTicket, setViewingTicket] = useState<TicketAdminRecord | null>(null);

  const [settingsForm, setSettingsForm] = useState<SettingsUpdatePayload | null>(null);
  const [prizeDrafts, setPrizeDrafts] = useState<PrizeCategory[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPrizeId, setSavingPrizeId] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [tList, cList, logs] = await Promise.all([
        tambolaService.getAdminTickets(),
        tambolaService.getAdminClaims(),
        tambolaService.getAuditLogs(),
      ]);
      setTickets(tList);
      setClaims(cList);
      setAuditLogs(logs);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Unable to load admin data',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoadingData(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (summary?.session && !settingsForm) {
      const s = summary.session;
      setSettingsForm({
        title: s.title,
        organization_name: s.organization_name,
        subtitle: s.subtitle,
        scheduled_at: s.scheduled_at.slice(0, 16),
        max_participants: s.max_participants,
        allow_tie_winners: s.allow_tie_winners,
        auto_approve_valid_claims: s.auto_approve_valid_claims,
      });
    }
    if (summary?.categories) {
      setPrizeDrafts(summary.categories.map((c) => ({ ...c })));
    }
  }, [summary, settingsForm]);

  const activeTickets = useMemo(() => tickets.filter((t) => t.is_active), [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeTickets.filter((t) => {
      if (statusFilter === 'CLAIMED' && !t.is_claimed) return false;
      if (statusFilter === 'AVAILABLE' && t.is_claimed) return false;
      if (!q) return true;
      return (
        String(t.slot_number).includes(q) ||
        t.ticket_code.toLowerCase().includes(q) ||
        (t.player_name ?? '').toLowerCase().includes(q)
      );
    });
  }, [activeTickets, searchQuery, statusFilter]);

  const handleSaveSettings = async () => {
    if (!settingsForm) return;
    setSavingSettings(true);
    try {
      await tambolaService.updateSettings({
        ...settingsForm,
        scheduled_at: new Date(settingsForm.scheduled_at).toISOString(),
      });
      await Promise.all([refreshSummary(), loadAdminData()]);
      pushToast({ tone: 'success', title: 'Event settings saved!' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Save failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSavePrize = async (cat: PrizeCategory) => {
    setSavingPrizeId(cat.id);
    try {
      await tambolaService.updatePrizeCategory(cat);
      await Promise.all([refreshSummary(), loadAdminData()]);
      pushToast({ tone: 'success', title: `Updated ${cat.name}` });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Prize update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSavingPrizeId(null);
    }
  };

  const handleReleaseSlot = async (t: TicketAdminRecord) => {
    if (!window.confirm(`Release Ticket #${String(t.slot_number).padStart(2, '0')} so another player can grab it?`)) {
      return;
    }
    try {
      await tambolaService.releaseTicketSlot(t.id);
      await Promise.all([refreshSummary(), loadAdminData()]);
      pushToast({ tone: 'info', title: `Ticket #${t.slot_number} is now available again` });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Release failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleRegenerateAll = async () => {
    if (
      !window.confirm(
        `Regenerate all ${summary?.session.max_participants ?? 50} tickets with brand-new random numbers? This resets any current claims and called numbers.`
      )
    ) {
      return;
    }
    try {
      await tambolaService.regenerateAllTickets();
      await Promise.all([refreshSummary(), loadAdminData()]);
      pushToast({
        tone: 'success',
        title: 'All tickets freshly randomized!',
        description: 'Every ticket slot now has a guaranteed-unique new grid.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Regeneration failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleReviewClaim = async (id: string, decision: 'verified' | 'rejected') => {
    try {
      await tambolaService.reviewClaim(id, decision, `Reviewed by ${staffUser?.email}`);
      await Promise.all([refreshSummary(), loadAdminData()]);
      pushToast({ tone: 'success', title: `Claim marked ${decision}` });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Review failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleResetGame = async (regenerateTickets: boolean) => {
    const msg = regenerateTickets
      ? 'Reset called numbers, claims, AND regenerate brand-new randomized tickets for everyone?'
      : 'Reset called numbers & claims while KEEPING the current 50 tickets?';
    if (!window.confirm(msg)) return;
    try {
      await tambolaService.resetGame(regenerateTickets);
      await Promise.all([refreshSummary(), loadAdminData()]);
      pushToast({
        tone: 'warning',
        title: regenerateTickets ? 'Game & tickets freshly reset' : 'Numbers & claims reset',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Reset failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const exportTickets = () => {
    downloadCsv(
      'mega-christmas-tambola-50-tickets.csv',
      ['Slot #', 'Ticket Code', 'Status', 'Player Name', 'Row 1', 'Row 2', 'Row 3'],
      activeTickets.map((t) => [
        t.slot_number,
        t.ticket_code,
        t.is_claimed ? 'Claimed' : 'Available',
        t.player_name ?? '',
        t.grid[0].filter((n) => n !== null).join(' '),
        t.grid[1].filter((n) => n !== null).join(' '),
        t.grid[2].filter((n) => n !== null).join(' '),
      ])
    );
  };

  const pendingClaimsCount = claims.filter((c) => c.status === 'pending').length;
  const verifiedCount = claims.filter((c) => c.status === 'verified').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#D5B16C] font-semibold">
            Event Management Console
          </p>
          <h1 className="font-display text-4xl font-bold text-[#FFF7E9]">Admin Dashboard</h1>
          <p className="text-xs text-[#FFF7E9]/70 mt-0.5">
            Signed in as <strong>{staffUser?.full_name}</strong> ({staffUser?.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary && <GameStatusBadge status={summary.session.status} />}
          <Link
            to="/host"
            className="btn-festive-red inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
          >
            <Mic2 className="w-4 h-4" />
            Open Host Room
          </Link>
          <button
            type="button"
            onClick={() => {
              void refreshSummary();
              void loadAdminData();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-[#D5B16C]/30 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void staffLogout()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-900/40 hover:bg-red-900/60 border border-red-400/35 text-xs font-semibold text-red-100"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: 'Tickets Taken',
            value: `${summary?.claimed_count ?? 0} / ${summary?.total_tickets ?? 50}`,
            icon: Ticket,
          },
          {
            label: 'Numbers Called',
            value: `${summary?.session.call_count ?? 0} / 90`,
            icon: RefreshCw,
          },
          {
            label: 'Verified Winners',
            value: `${verifiedCount}`,
            icon: Gift,
          },
          {
            label: 'Pending Claims',
            value: `${pendingClaimsCount}`,
            icon: ShieldCheck,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="card-pine rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-[#D5B16C]">
              <span className="text-[11px] uppercase tracking-wider font-semibold">{kpi.label}</span>
              <kpi.icon className="w-4 h-4" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold text-[#FFF7E9] mt-2 tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: 'tickets' as const, label: `Tickets (${activeTickets.length})`, icon: Ticket },
          { id: 'prizes' as const, label: 'Winning Categories', icon: Gift },
          { id: 'claims' as const, label: `Claims (${claims.length})`, icon: CheckCircle2 },
          { id: 'settings' as const, label: 'Settings', icon: Settings },
          { id: 'audit' as const, label: 'Audit Log', icon: ClipboardList },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
              tab === t.id
                ? 'bg-[#D5B16C] text-[#123B32] border-[#E8CF99]'
                : 'bg-[#0B2620]/70 text-[#FFF7E9]/80 border-[#D5B16C]/25 hover:bg-white/10'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* 50 RANDOMIZED TICKETS TAB */}
      {tab === 'tickets' && (
        <div className="card-ivory rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-[#123B32]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search slot #, code, or player name..."
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white pl-9 pr-3 py-2 text-xs text-[#123B32]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'CLAIMED' | 'AVAILABLE')}
                className="rounded-xl border border-[#123B32]/25 bg-white px-3 py-2 text-xs text-[#123B32]"
              >
                <option value="ALL">All Status</option>
                <option value="CLAIMED">Taken</option>
                <option value="AVAILABLE">Available</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRegenerateAll}
                className="btn-festive-red inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Regenerate All {activeTickets.length} Tickets
              </button>
              <button
                type="button"
                onClick={exportTickets}
                className="btn-gold inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D5B16C]/50 text-[#123B32]/70 uppercase tracking-wider">
                  <th className="py-2.5 px-2">Slot</th>
                  <th className="py-2.5 px-2">Ticket Code</th>
                  <th className="py-2.5 px-2">Player</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5B16C]/25">
                {filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-white/60">
                    <td className="py-2.5 px-2 font-mono font-bold text-[#123B32]">
                      #{String(t.slot_number).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-2 font-mono font-semibold text-[#A62E36]">
                      {t.ticket_code}
                    </td>
                    <td className="py-2.5 px-2 font-medium text-[#123B32]">
                      {t.is_claimed
                        ? t.player_name || `Player #${String(t.slot_number).padStart(2, '0')}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.is_claimed
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-[#F3E7D1] text-[#123B32]/75'
                        }`}
                      >
                        {t.is_claimed ? 'Taken' : 'Available'}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingTicket(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#123B32] text-[#FFF7E9] text-[11px] font-semibold mr-1.5"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                      {t.is_claimed && (
                        <button
                          type="button"
                          onClick={() => handleReleaseSlot(t)}
                          className="px-2.5 py-1 rounded-lg border border-[#123B32]/25 text-[11px] font-semibold text-[#123B32]"
                        >
                          Release
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && settingsForm && (
        <div className="space-y-6">
          <div className="card-ivory rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123B32]">
              Game Configuration
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  value={settingsForm.title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, title: e.target.value })}
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
                  Host Label
                </label>
                <input
                  type="text"
                  value={settingsForm.organization_name}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, organization_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
                  Hero Subtitle
                </label>
                <input
                  type="text"
                  value={settingsForm.subtitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
                  Scheduled Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={settingsForm.scheduled_at}
                  onChange={(e) => setSettingsForm({ ...settingsForm, scheduled_at: e.target.value })}
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#123B32] mb-1">
                  Total Randomized Tickets
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={settingsForm.max_participants}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      max_participants: Math.max(1, Math.min(200, Number(e.target.value))),
                    })
                  }
                  className="w-full rounded-xl border border-[#123B32]/25 bg-white px-4 py-2.5 text-sm text-[#123B32]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              {[
                { key: 'allow_tie_winners' as const, label: 'Allow Tie Winners on Same Draw' },
                { key: 'auto_approve_valid_claims' as const, label: 'Auto-Approve Validated Claims' },
              ].map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#D5B16C]/50 px-4 py-3 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#123B32]">{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={settingsForm[toggle.key]}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, [toggle.key]: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#1D604B]"
                  />
                </label>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#123B32]/65">
                Backend Mode:{' '}
                <strong>
                  {tambolaService.isSupabaseMode ? 'Supabase PostgreSQL Live' : 'Local Preview Mode'}
                </strong>
              </span>
              <button
                type="button"
                disabled={savingSettings}
                onClick={handleSaveSettings}
                className="btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-red-950/55 border border-red-400/40 p-6">
            <h3 className="font-display text-2xl font-bold text-red-100">Reset Controls</h3>
            <p className="text-xs text-red-100/75 mt-1">
              Use before a fresh round. Every reset is logged in the Audit Log.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleResetGame(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Numbers & Claims (Keep Tickets)
              </button>
              <button
                type="button"
                onClick={() => handleResetGame(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#A62E36] hover:bg-[#BA3941] text-white text-xs font-bold"
              >
                <XCircle className="w-4 h-4" />
                Full Reset & Randomize All Tickets
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRIZE CATEGORIES TAB */}
      {tab === 'prizes' && (
        <div className="grid md:grid-cols-2 gap-5">
          {prizeDrafts.map((cat, idx) => (
            <div key={cat.id} className="card-ivory rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#A62E36] uppercase">
                  {cat.rule_key.replace('_', ' ')}
                </span>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#123B32] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cat.is_enabled}
                    onChange={(e) => {
                      const next = [...prizeDrafts];
                      next[idx] = { ...cat, is_enabled: e.target.checked };
                      setPrizeDrafts(next);
                    }}
                    className="accent-[#1D604B]"
                  />
                  Enabled
                </label>
              </div>
              <input
                type="text"
                value={cat.name}
                onChange={(e) => {
                  const next = [...prizeDrafts];
                  next[idx] = { ...cat, name: e.target.value };
                  setPrizeDrafts(next);
                }}
                className="w-full rounded-xl border border-[#123B32]/25 bg-white px-3 py-2 text-sm font-bold text-[#123B32]"
              />
              <textarea
                rows={2}
                value={cat.description}
                onChange={(e) => {
                  const next = [...prizeDrafts];
                  next[idx] = { ...cat, description: e.target.value };
                  setPrizeDrafts(next);
                }}
                className="w-full rounded-xl border border-[#123B32]/25 bg-white px-3 py-2 text-xs text-[#123B32]"
              />
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold uppercase text-[#123B32]/65">
                    Optional Note
                  </label>
                  <input
                    type="text"
                    value={cat.prize_label}
                    placeholder="Optional label (leave blank to hide)"
                    onChange={(e) => {
                      const next = [...prizeDrafts];
                      next[idx] = { ...cat, prize_label: e.target.value };
                      setPrizeDrafts(next);
                    }}
                    className="w-full rounded-lg border border-[#123B32]/25 bg-white px-2.5 py-1.5 text-xs text-[#123B32]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#123B32]/65">
                    Max Winners
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={cat.max_winners}
                    onChange={(e) => {
                      const next = [...prizeDrafts];
                      next[idx] = { ...cat, max_winners: Math.max(1, Number(e.target.value)) };
                      setPrizeDrafts(next);
                    }}
                    className="w-full rounded-lg border border-[#123B32]/25 bg-white px-2.5 py-1.5 text-xs text-[#123B32]"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={savingPrizeId === cat.id}
                onClick={() => handleSavePrize(cat)}
                className="btn-gold w-full py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {savingPrizeId === cat.id ? 'Saving...' : 'Save Prize'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* CLAIMS TAB */}
      {tab === 'claims' && (
        <div className="card-ivory rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold text-[#123B32] mb-4">
            Claims Validation Log
          </h2>
          {claims.length === 0 ? (
            <p className="text-sm text-[#123B32]/65 py-8 text-center">
              No claims submitted yet during this session.
            </p>
          ) : (
            <div className="space-y-3">
              {claims.map((cl) => (
                <div
                  key={cl.id}
                  className="rounded-2xl bg-white border border-[#D5B16C]/50 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#123B32]">{cl.category_name}</span>
                      <ClaimStatusBadge status={cl.status} />
                    </div>
                    <p className="text-xs text-[#123B32]/85 mt-1">
                      <strong>{cl.player_name}</strong> • Ticket #{String(cl.slot_number).padStart(2, '0')} •{' '}
                      <span className="font-mono">{cl.ticket_code}</span>
                    </p>
                    <p className="text-[11px] text-[#123B32]/70 mt-0.5">{cl.validation_reason}</p>
                  </div>
                  {cl.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReviewClaim(cl.id, 'verified')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewClaim(cl.id, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-red-100 text-[#A62E36] text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AUDIT LOG TAB */}
      {tab === 'audit' && (
        <div className="card-ivory rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold text-[#123B32] mb-4">
            Activity & Audit Log
          </h2>
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl bg-white border border-[#D5B16C]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-[#A62E36] uppercase">{log.action}</span>
                  <span className="text-[#123B32]/65 ml-2">by {log.actor_email} ({log.actor_role})</span>
                  <p className="font-mono text-[11px] text-[#123B32]/70 mt-0.5">
                    {JSON.stringify(log.details)}
                  </p>
                </div>
                <span className="text-[11px] text-[#123B32]/55 whitespace-nowrap">
                  {new Date(log.created_at).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ticket Inspector Modal */}
      {viewingTicket && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewingTicket(null)}
        >
          <div className="max-w-3xl w-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setViewingTicket(null)}
              className="mb-2 ml-auto flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white text-[#123B32] text-xs font-bold"
            >
              <X className="w-4 h-4" /> Close
            </button>
            <TambolaTicketCard
              grid={viewingTicket.grid}
              ticketCode={viewingTicket.ticket_code}
              ownerName={
                viewingTicket.player_name ||
                `Player #${String(viewingTicket.slot_number).padStart(2, '0')}`
              }
              department={`Slot #${String(viewingTicket.slot_number).padStart(2, '0')} • ${
                viewingTicket.is_claimed ? 'Taken' : 'Available'
              }`}
              calledSet={new Set(summary?.called_numbers.map((c) => c.number) ?? [])}
            />
          </div>
        </div>
      )}
    </div>
  );
}
