import { APP_ENV, STORAGE_KEYS } from '../lib/env';
import { DEMO_STAFF_ACCOUNTS } from '../lib/constants';
import {
  formatTicketCode,
  generateTambolaTicket,
  sha256Hex,
  validateClaim,
} from '../lib/tambolaEngine';
import type {
  AuditLogEntry,
  CalledNumberEntry,
  ClaimAdminRecord,
  ClaimStatus,
  ClaimSubmitResult,
  GameSession,
  GameStatus,
  PlayerSessionData,
  PrizeCategory,
  PrizeRuleKey,
  PublicEventSummary,
  SettingsUpdatePayload,
  StaffUser,
  TambolaGrid,
  TicketAdminRecord,
  WinnerEntry,
} from '../types/tambola';

interface StoredTicket {
  id: string;
  session_id: string;
  slot_number: number;
  ticket_code: string;
  player_name: string | null;
  grid: TambolaGrid;
  numbers: number[];
  grid_hash: string;
  access_token_hash: string | null;
  is_claimed: boolean;
  is_active: boolean;
  issued_at: string;
  claimed_at: string | null;
}

interface StoredClaim {
  id: string;
  session_id: string;
  category_id: string;
  ticket_id: string;
  status: ClaimStatus;
  auto_validated: boolean;
  validation_reason: string;
  claimed_at_sequence: number;
  winning_number: number | null;
  matched_numbers: number[];
  review_notes: string | null;
  claimed_at: string;
  reviewed_at: string | null;
}

interface LocalDatabase {
  session: GameSession;
  categories: PrizeCategory[];
  tickets: StoredTicket[];
  called_numbers: CalledNumberEntry[];
  claims: StoredClaim[];
  audit_logs: AuditLogEntry[];
}

const CHANNEL_NAME = 'mct_tambola_sync_v2';
let broadcastChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  }
  return broadcastChannel;
}

function emitUpdate(type: 'summary' | 'number' | 'winner' | 'all', payload?: Record<string, unknown>): void {
  const ch = getChannel();
  if (ch) {
    ch.postMessage({ type, payload, ts: Date.now() });
  }
  window.dispatchEvent(new CustomEvent('mct-tambola-local-update', { detail: { type, payload } }));
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function defaultCategories(sessionId: string): PrizeCategory[] {
  const items: Array<Omit<PrizeCategory, 'id' | 'session_id'>> = [
    {
      rule_key: 'early_five',
      name: 'Early Five (Jaldi 5)',
      short_label: 'Early 5',
      description: 'First player to mark any 5 numbers anywhere on their ticket.',
      prize_label: '',
      prize_value_inr: 0,
      max_winners: 1,
      display_order: 1,
      is_enabled: true,
    },
    {
      rule_key: 'top_line',
      name: 'Top Line',
      short_label: 'Top Row',
      description: 'All 5 numbers in the top row of your ticket.',
      prize_label: '',
      prize_value_inr: 0,
      max_winners: 1,
      display_order: 2,
      is_enabled: true,
    },
    {
      rule_key: 'middle_line',
      name: 'Middle Line',
      short_label: 'Mid Row',
      description: 'All 5 numbers in the middle row of your ticket.',
      prize_label: '',
      prize_value_inr: 0,
      max_winners: 1,
      display_order: 3,
      is_enabled: true,
    },
    {
      rule_key: 'bottom_line',
      name: 'Bottom Line',
      short_label: 'Bot Row',
      description: 'All 5 numbers in the bottom row of your ticket.',
      prize_label: '',
      prize_value_inr: 0,
      max_winners: 1,
      display_order: 4,
      is_enabled: true,
    },
    {
      rule_key: 'full_house',
      name: 'Full House (Bumper)',
      short_label: 'Full House',
      description: 'All 15 numbers on your digital Tambola ticket.',
      prize_label: '',
      prize_value_inr: 0,
      max_winners: 1,
      display_order: 5,
      is_enabled: true,
    },
  ];
  return items.map((item) => ({
    ...item,
    id: `cat-${item.rule_key}`,
    session_id: sessionId,
  }));
}

/** Generates `count` (default 50) guaranteed-unique randomized 3x9 Tambola tickets */
function generateTicketPool(sessionId: string, count: number): StoredTicket[] {
  const now = new Date().toISOString();
  const usedHashes = new Set<string>();
  const tickets: StoredTicket[] = [];

  for (let i = 1; i <= count; i++) {
    let gen = generateTambolaTicket();
    let tries = 0;
    while (usedHashes.has(gen.gridHash) && tries < 30) {
      gen = generateTambolaTicket();
      tries++;
    }
    usedHashes.add(gen.gridHash);

    tickets.push({
      id: uuid(),
      session_id: sessionId,
      slot_number: i,
      ticket_code: formatTicketCode(i),
      player_name: null,
      grid: gen.grid,
      numbers: gen.numbers,
      grid_hash: gen.gridHash,
      access_token_hash: null,
      is_claimed: false,
      is_active: true,
      issued_at: now,
      claimed_at: null,
    });
  }

  return tickets;
}

function createSeedDatabase(): LocalDatabase {
  const sessionId = APP_ENV.sessionId;
  const now = new Date().toISOString();
  const maxPlayers = APP_ENV.defaultMaxPlayers;

  const session: GameSession = {
    id: sessionId,
    title: 'Mega Christmas Tambola',
    organization_name: APP_ENV.organizationName,
    subtitle: '90 Numbers. 50 Players. Multiple Winners.',
    scheduled_at: new Date('2026-12-23T16:00:00+05:30').toISOString(),
    status: 'upcoming',
    max_participants: maxPlayers,
    allow_tie_winners: true,
    auto_approve_valid_claims: true,
    current_number: null,
    call_count: 0,
    started_at: null,
    ended_at: null,
    updated_at: now,
  };

  return {
    session,
    categories: defaultCategories(sessionId),
    tickets: generateTicketPool(sessionId, maxPlayers),
    called_numbers: [],
    claims: [],
    audit_logs: [
      {
        id: uuid(),
        session_id: sessionId,
        actor_email: 'admin@company.com',
        actor_role: 'admin',
        action: 'ticket_pool_generated',
        details: { count: maxPlayers, mode: 'local_preview' },
        created_at: now,
      },
    ],
  };
}

function loadDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.localDb);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (parsed?.session && Array.isArray(parsed.tickets) && Array.isArray(parsed.categories)) {
        return parsed;
      }
    }
  } catch {
    // Re-seed if corrupted
  }
  const seeded = createSeedDatabase();
  saveDb(seeded);
  return seeded;
}

function saveDb(db: LocalDatabase): void {
  localStorage.setItem(STORAGE_KEYS.localDb, JSON.stringify(db));
}

function addAudit(db: LocalDatabase, action: string, details: Record<string, unknown> = {}): void {
  const staff = getLocalStaffUser();
  db.audit_logs.unshift({
    id: uuid(),
    session_id: db.session.id,
    actor_email: staff?.email ?? 'system',
    actor_role: staff?.role ?? 'system',
    action,
    details,
    created_at: new Date().toISOString(),
  });
  db.audit_logs = db.audit_logs.slice(0, 200);
}

function buildSummary(db: LocalDatabase): PublicEventSummary {
  const ticketMap = new Map(db.tickets.map((t) => [t.id, t]));
  const catMap = new Map(db.categories.map((c) => [c.id, c]));

  const activeTickets = db.tickets.filter((t) => t.is_active);
  const claimedCount = activeTickets.filter((t) => t.is_claimed).length;

  const categories = [...db.categories]
    .sort((a, b) => a.display_order - b.display_order)
    .map((cat) => ({
      ...cat,
      verified_count: db.claims.filter((c) => c.category_id === cat.id && c.status === 'verified').length,
      pending_count: db.claims.filter((c) => c.category_id === cat.id && c.status === 'pending').length,
    }));

  const winners: WinnerEntry[] = db.claims
    .filter((c) => c.status === 'verified')
    .map((c) => {
      const t = ticketMap.get(c.ticket_id);
      const cat = catMap.get(c.category_id);
      if (!t || !cat) return null;
      return {
        claim_id: c.id,
        category_id: cat.id,
        category_name: cat.name,
        rule_key: cat.rule_key,
        prize_label: cat.prize_label,
        prize_value_inr: cat.prize_value_inr,
        winner_name: t.player_name || `Player #${String(t.slot_number).padStart(2, '0')}`,
        slot_number: t.slot_number,
        ticket_code: t.ticket_code,
        winning_number: c.winning_number,
        claimed_at_sequence: c.claimed_at_sequence,
        matched_numbers: c.matched_numbers,
        claimed_at: c.claimed_at,
      };
    })
    .filter((w): w is WinnerEntry => w !== null)
    .sort((a, b) => {
      const oa = catMap.get(a.category_id)?.display_order ?? 99;
      const ob = catMap.get(b.category_id)?.display_order ?? 99;
      return oa !== ob ? oa - ob : a.claimed_at.localeCompare(b.claimed_at);
    });

  return {
    session: db.session,
    total_tickets: activeTickets.length,
    claimed_count: claimedCount,
    available_count: Math.max(0, activeTickets.length - claimedCount),
    categories,
    called_numbers: [...db.called_numbers].sort((a, b) => a.sequence_no - b.sequence_no),
    winners,
  };
}

function buildPlayerSessionData(
  db: LocalDatabase,
  t: StoredTicket,
  accessToken?: string
): PlayerSessionData {
  const myClaims = db.claims
    .filter((c) => c.ticket_id === t.id)
    .sort((a, b) => b.claimed_at.localeCompare(a.claimed_at))
    .map((c) => ({
      id: c.id,
      category_id: c.category_id,
      status: c.status,
      validation_reason: c.validation_reason,
      winning_number: c.winning_number,
      claimed_at: c.claimed_at,
    }));

  return {
    access_token: accessToken,
    ticket: {
      id: t.id,
      slot_number: t.slot_number,
      ticket_code: t.ticket_code,
      player_name: t.player_name || `Player #${String(t.slot_number).padStart(2, '0')}`,
      grid: t.grid,
      numbers: t.numbers,
      issued_at: t.issued_at,
      claimed_at: t.claimed_at,
    },
    my_claims: myClaims,
  };
}

function secureRandomIndex(length: number): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % length;
  }
  return Math.floor(Math.random() * length);
}

// ----------------------------------------------------------------------------
// LOCAL AUTH HELPERS
// ----------------------------------------------------------------------------
export function getLocalStaffUser(): StaffUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.localStaffSession);
    if (!raw) return null;
    return JSON.parse(raw) as StaffUser;
  } catch {
    return null;
  }
}

export async function localStaffLogin(email: string, password: string): Promise<StaffUser> {
  const cleanEmail = email.trim().toLowerCase();
  const match = DEMO_STAFF_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === cleanEmail && a.password === password
  );
  if (!match) {
    throw new Error('Invalid email or password.');
  }
  const user: StaffUser = {
    id: match.id,
    email: match.email,
    full_name: match.full_name,
    role: match.role,
  };
  localStorage.setItem(STORAGE_KEYS.localStaffSession, JSON.stringify(user));
  return user;
}

export function localStaffLogout(): void {
  localStorage.removeItem(STORAGE_KEYS.localStaffSession);
}

// ----------------------------------------------------------------------------
// PUBLIC / PLAYER OPERATIONS (NO REGISTRATION!)
// ----------------------------------------------------------------------------
export function localGetPublicSummary(): PublicEventSummary {
  return buildSummary(loadDb());
}

export async function localGrabRandomTicket(playerName?: string): Promise<PlayerSessionData> {
  const db = loadDb();
  const available = db.tickets.filter((t) => t.is_active && !t.is_claimed);
  if (available.length === 0) {
    throw new Error('All 50 randomized tickets have already been handed out!');
  }

  const picked = available[secureRandomIndex(available.length)];
  const rawToken = `${uuid()}-${uuid()}`;
  const cleanName = playerName?.trim().slice(0, 40) || null;

  picked.is_claimed = true;
  picked.player_name = cleanName;
  picked.claimed_at = new Date().toISOString();
  picked.access_token_hash = await sha256Hex(rawToken);

  saveDb(db);
  emitUpdate('summary');

  return buildPlayerSessionData(db, picked, rawToken);
}

export async function localRerollRandomTicket(
  accessToken: string,
  playerName?: string
): Promise<PlayerSessionData> {
  const db = loadDb();
  if (db.session.status !== 'upcoming') {
    throw new Error('Tickets are locked once the game has started.');
  }
  const hash = await sha256Hex(accessToken);
  const current = db.tickets.find((t) => t.access_token_hash === hash && t.is_active);
  if (!current) {
    throw new Error('Ticket session not found.');
  }

  // Generate a brand-new unique randomized grid for this slot
  const otherHashes = new Set(db.tickets.filter((t) => t.id !== current.id).map((t) => t.grid_hash));
  let gen = generateTambolaTicket();
  for (let i = 0; i < 30 && otherHashes.has(gen.gridHash); i++) {
    gen = generateTambolaTicket();
  }

  current.grid = gen.grid;
  current.numbers = gen.numbers;
  current.grid_hash = gen.gridHash;
  current.ticket_code = formatTicketCode(current.slot_number);
  current.issued_at = new Date().toISOString();
  if (playerName !== undefined) {
    current.player_name = playerName.trim().slice(0, 40) || null;
  }

  saveDb(db);
  emitUpdate('summary');

  return buildPlayerSessionData(db, current, accessToken);
}

export async function localUpdatePlayerName(
  accessToken: string,
  playerName: string
): Promise<PlayerSessionData> {
  const db = loadDb();
  const hash = await sha256Hex(accessToken);
  const ticket = db.tickets.find((t) => t.access_token_hash === hash && t.is_active);
  if (!ticket) {
    throw new Error('Ticket session not found.');
  }
  ticket.player_name = playerName.trim().slice(0, 40) || null;
  saveDb(db);
  emitUpdate('summary');
  return buildPlayerSessionData(db, ticket, accessToken);
}

export async function localGetTicketByToken(token: string): Promise<PlayerSessionData | null> {
  if (!token) return null;
  const db = loadDb();
  const hash = await sha256Hex(token);
  const t = db.tickets.find((item) => item.access_token_hash === hash && item.is_active);
  if (!t) return null;
  return buildPlayerSessionData(db, t, token);
}

export async function localFindTicketByCode(query: string): Promise<PlayerSessionData> {
  const db = loadDb();
  const clean = query.trim().toUpperCase();
  if (!clean) throw new Error('Enter a Ticket Code or ticket number (1–50).');

  let match: StoredTicket | undefined;
  const numericOnly = clean.replace(/^#/, '');
  if (/^\d{1,3}$/.test(numericOnly)) {
    const slot = Number(numericOnly);
    match = db.tickets.find((t) => t.slot_number === slot && t.is_active);
  } else {
    match = db.tickets.find((t) => t.ticket_code.toUpperCase() === clean && t.is_active);
  }

  if (!match) {
    throw new Error(`No ticket found for "${query}". Try a number from 1 to ${db.tickets.length}.`);
  }

  const newToken = `${uuid()}-${uuid()}`;
  match.is_claimed = true;
  if (!match.claimed_at) match.claimed_at = new Date().toISOString();
  match.access_token_hash = await sha256Hex(newToken);
  saveDb(db);
  emitUpdate('summary');

  return buildPlayerSessionData(db, match, newToken);
}

export async function localSubmitClaim(
  accessToken: string,
  categoryId: string
): Promise<ClaimSubmitResult> {
  const db = loadDb();
  const hash = await sha256Hex(accessToken);
  const ticket = db.tickets.find((item) => item.access_token_hash === hash && item.is_active);
  if (!ticket) {
    throw new Error('Grab a ticket first before claiming a prize.');
  }

  const cat = db.categories.find((c) => c.id === categoryId && c.is_enabled);
  if (!cat) throw new Error('This prize category is not available.');

  if (db.session.status !== 'live' && db.session.status !== 'paused') {
    throw new Error('Claims can only be submitted while the game is live or paused.');
  }

  if (
    db.claims.some(
      (c) =>
        c.ticket_id === ticket.id &&
        c.category_id === cat.id &&
        (c.status === 'verified' || c.status === 'pending')
    )
  ) {
    throw new Error(`You have already submitted a claim for ${cat.name}.`);
  }

  const lastSeq = db.called_numbers.length
    ? Math.max(...db.called_numbers.map((cn) => cn.sequence_no))
    : 0;
  const lastNum = lastSeq
    ? db.called_numbers.find((cn) => cn.sequence_no === lastSeq)?.number ?? null
    : null;

  const verifiedForCat = db.claims.filter((c) => c.category_id === cat.id && c.status === 'verified');
  if (verifiedForCat.length >= cat.max_winners) {
    const isSameDrawTie =
      db.session.allow_tie_winners &&
      verifiedForCat.some((c) => c.claimed_at_sequence === lastSeq);
    if (!isSameDrawTie) {
      throw new Error(`${cat.name} has already been claimed!`);
    }
  }

  const calledNums = db.called_numbers.map((c) => c.number);
  const validation = validateClaim(ticket.grid, calledNums, cat.rule_key);

  let status: ClaimStatus = 'rejected';
  let reason = validation.reason;
  if (validation.valid) {
    if (db.session.auto_approve_valid_claims) {
      status = 'verified';
    } else {
      status = 'pending';
      reason = 'Valid ticket verified! Waiting for host confirmation.';
    }
  }

  const now = new Date().toISOString();
  const claim: StoredClaim = {
    id: uuid(),
    session_id: db.session.id,
    category_id: cat.id,
    ticket_id: ticket.id,
    status,
    auto_validated: validation.valid,
    validation_reason: reason,
    claimed_at_sequence: lastSeq,
    winning_number: lastNum,
    matched_numbers: validation.matchedNumbers,
    review_notes: null,
    claimed_at: now,
    reviewed_at: status === 'pending' ? null : now,
  };

  db.claims.push(claim);
  saveDb(db);

  const winnerName = ticket.player_name || `Player #${String(ticket.slot_number).padStart(2, '0')}`;
  if (status === 'verified') {
    emitUpdate('winner', {
      winnerName,
      categoryName: cat.name,
    });
  } else {
    emitUpdate('summary');
  }

  return {
    claim_id: claim.id,
    status,
    valid: validation.valid,
    reason,
    category_name: cat.name,
    prize_label: cat.prize_label,
    matched_numbers: validation.matchedNumbers,
    winning_number: lastNum,
  };
}

// ----------------------------------------------------------------------------
// HOST & ADMIN OPERATIONS
// ----------------------------------------------------------------------------
function requireRole(allowed: Array<'admin' | 'host'>): StaffUser {
  const user = getLocalStaffUser();
  if (!user || !allowed.includes(user.role)) {
    throw new Error('Unauthorized action. Please sign in with an authorized account.');
  }
  return user;
}

export function localSetGameStatus(status: GameStatus): GameSession {
  requireRole(['admin', 'host']);
  const db = loadDb();
  db.session.status = status;
  if (status === 'live' && !db.session.started_at) {
    db.session.started_at = new Date().toISOString();
  }
  if (status === 'completed') {
    db.session.ended_at = new Date().toISOString();
  }
  db.session.updated_at = new Date().toISOString();
  addAudit(db, 'game_status_changed', { status });
  saveDb(db);
  emitUpdate('summary');
  return db.session;
}

export function localCallNextNumber(): CalledNumberEntry {
  requireRole(['admin', 'host']);
  const db = loadDb();
  if (db.session.status !== 'live') {
    throw new Error('Game must be LIVE before calling numbers.');
  }
  const calledSet = new Set(db.called_numbers.map((c) => c.number));
  const remaining: number[] = [];
  for (let n = 1; n <= 90; n++) {
    if (!calledSet.has(n)) remaining.push(n);
  }
  if (remaining.length === 0) {
    throw new Error('All 90 numbers have already been called!');
  }

  const number = remaining[secureRandomIndex(remaining.length)];
  const entry: CalledNumberEntry = {
    number,
    sequence_no: db.called_numbers.length + 1,
    called_at: new Date().toISOString(),
  };

  db.called_numbers.push(entry);
  db.session.current_number = number;
  db.session.call_count = entry.sequence_no;
  db.session.updated_at = entry.called_at;
  addAudit(db, 'number_called', { number, sequence_no: entry.sequence_no, mode: 'random' });
  saveDb(db);
  emitUpdate('number', { number, sequence_no: entry.sequence_no });
  return entry;
}

export function localCallSpecificNumber(num: number): CalledNumberEntry {
  requireRole(['admin', 'host']);
  const db = loadDb();
  if (db.session.status !== 'live') {
    throw new Error('Game must be LIVE before calling numbers.');
  }
  if (!Number.isInteger(num) || num < 1 || num > 90) {
    throw new Error('Number must be between 1 and 90.');
  }
  if (db.called_numbers.some((c) => c.number === num)) {
    throw new Error(`Number ${num} has already been called.`);
  }

  const entry: CalledNumberEntry = {
    number: num,
    sequence_no: db.called_numbers.length + 1,
    called_at: new Date().toISOString(),
  };

  db.called_numbers.push(entry);
  db.session.current_number = num;
  db.session.call_count = entry.sequence_no;
  db.session.updated_at = entry.called_at;
  addAudit(db, 'number_called', { number: num, sequence_no: entry.sequence_no, mode: 'manual' });
  saveDb(db);
  emitUpdate('number', { number: num, sequence_no: entry.sequence_no });
  return entry;
}

export function localUndoLastNumber(): void {
  requireRole(['admin', 'host']);
  const db = loadDb();
  if (db.called_numbers.length === 0) {
    throw new Error('No called numbers to undo.');
  }
  const sorted = [...db.called_numbers].sort((a, b) => b.sequence_no - a.sequence_no);
  const last = sorted[0];

  if (db.claims.some((c) => c.claimed_at_sequence === last.sequence_no && c.status === 'verified')) {
    throw new Error(`Cannot undo number ${last.number} because a verified claim exists on this draw.`);
  }

  db.called_numbers = db.called_numbers.filter((c) => c.sequence_no !== last.sequence_no);
  const prev = sorted[1];
  db.session.current_number = prev ? prev.number : null;
  db.session.call_count = prev ? prev.sequence_no : 0;
  db.session.updated_at = new Date().toISOString();
  addAudit(db, 'number_undone', { number: last.number, sequence_no: last.sequence_no });
  saveDb(db);
  emitUpdate('summary');
}

export function localGetAdminTickets(): TicketAdminRecord[] {
  requireRole(['admin', 'host']);
  const db = loadDb();
  return [...db.tickets]
    .sort((a, b) => a.slot_number - b.slot_number)
    .map((t) => ({
      id: t.id,
      slot_number: t.slot_number,
      ticket_code: t.ticket_code,
      player_name: t.player_name,
      grid: t.grid,
      numbers: t.numbers,
      is_claimed: t.is_claimed,
      is_active: t.is_active,
      issued_at: t.issued_at,
      claimed_at: t.claimed_at,
    }));
}

export function localReleaseTicketSlot(ticketId: string): void {
  requireRole(['admin']);
  const db = loadDb();
  const t = db.tickets.find((item) => item.id === ticketId);
  if (!t) throw new Error('Ticket not found.');
  t.is_claimed = false;
  t.player_name = null;
  t.claimed_at = null;
  t.access_token_hash = null;
  addAudit(db, 'ticket_released', { slot_number: t.slot_number, ticket_code: t.ticket_code });
  saveDb(db);
  emitUpdate('summary');
}

export function localGetAdminClaims(): ClaimAdminRecord[] {
  requireRole(['admin', 'host']);
  const db = loadDb();
  const tMap = new Map(db.tickets.map((t) => [t.id, t]));
  const cMap = new Map(db.categories.map((c) => [c.id, c]));

  return [...db.claims]
    .sort((a, b) => b.claimed_at.localeCompare(a.claimed_at))
    .map((cl) => {
      const t = tMap.get(cl.ticket_id);
      const cat = cMap.get(cl.category_id);
      return {
        id: cl.id,
        category_id: cl.category_id,
        category_name: cat?.name ?? 'Unknown',
        rule_key: (cat?.rule_key ?? 'early_five') as PrizeRuleKey,
        player_name:
          t?.player_name || (t ? `Player #${String(t.slot_number).padStart(2, '0')}` : 'Unknown'),
        slot_number: t?.slot_number ?? 0,
        ticket_code: t?.ticket_code ?? '—',
        ticket_grid: t?.grid ?? [[], [], []],
        status: cl.status,
        auto_validated: cl.auto_validated,
        validation_reason: cl.validation_reason,
        claimed_at_sequence: cl.claimed_at_sequence,
        winning_number: cl.winning_number,
        matched_numbers: cl.matched_numbers,
        review_notes: cl.review_notes,
        claimed_at: cl.claimed_at,
        reviewed_at: cl.reviewed_at,
      };
    });
}

export function localReviewClaim(
  claimId: string,
  decision: 'verified' | 'rejected',
  notes?: string
): void {
  requireRole(['admin', 'host']);
  const db = loadDb();
  const claim = db.claims.find((c) => c.id === claimId);
  if (!claim) throw new Error('Claim not found.');
  claim.status = decision;
  claim.review_notes = notes?.trim() || null;
  claim.reviewed_at = new Date().toISOString();
  addAudit(db, 'claim_reviewed', { claim_id: claimId, decision, notes: claim.review_notes });
  saveDb(db);

  if (decision === 'verified') {
    const t = db.tickets.find((item) => item.id === claim.ticket_id);
    const cat = db.categories.find((item) => item.id === claim.category_id);
    emitUpdate('winner', {
      winnerName: t?.player_name || (t ? `Player #${String(t.slot_number).padStart(2, '0')}` : 'Winner'),
      categoryName: cat?.name,
    });
  } else {
    emitUpdate('summary');
  }
}

export function localUpdateSettings(payload: SettingsUpdatePayload): GameSession {
  requireRole(['admin']);
  const db = loadDb();
  const newMax = Math.max(1, Math.min(200, Math.round(payload.max_participants)));
  const prevMax = db.tickets.length;

  db.session = {
    ...db.session,
    ...payload,
    max_participants: newMax,
    updated_at: new Date().toISOString(),
  };

  // Expand pool cleanly if admin raises ticket count above current count
  if (newMax > prevMax) {
    const existingHashes = new Set(db.tickets.map((t) => t.grid_hash));
    const now = new Date().toISOString();
    for (let i = prevMax + 1; i <= newMax; i++) {
      let gen = generateTambolaTicket();
      for (let k = 0; k < 30 && existingHashes.has(gen.gridHash); k++) {
        gen = generateTambolaTicket();
      }
      existingHashes.add(gen.gridHash);
      db.tickets.push({
        id: uuid(),
        session_id: db.session.id,
        slot_number: i,
        ticket_code: formatTicketCode(i),
        player_name: null,
        grid: gen.grid,
        numbers: gen.numbers,
        grid_hash: gen.gridHash,
        access_token_hash: null,
        is_claimed: false,
        is_active: true,
        issued_at: now,
        claimed_at: null,
      });
    }
  } else if (newMax < prevMax) {
    // Soft-deactivate extra unclaimed tail slots
    db.tickets.forEach((t) => {
      if (t.slot_number > newMax) t.is_active = false;
      else t.is_active = true;
    });
  } else {
    db.tickets.forEach((t) => {
      t.is_active = true;
    });
  }

  addAudit(db, 'settings_updated', { ...payload });
  saveDb(db);
  emitUpdate('summary');
  return db.session;
}

export function localUpdatePrizeCategory(category: PrizeCategory): PrizeCategory {
  requireRole(['admin']);
  const db = loadDb();
  const idx = db.categories.findIndex((c) => c.id === category.id);
  if (idx === -1) throw new Error('Prize category not found.');
  db.categories[idx] = { ...db.categories[idx], ...category };
  addAudit(db, 'prize_category_updated', {
    name: category.name,
    prize_label: category.prize_label,
    is_enabled: category.is_enabled,
  });
  saveDb(db);
  emitUpdate('summary');
  return db.categories[idx];
}

export function localGetAuditLogs(): AuditLogEntry[] {
  requireRole(['admin', 'host']);
  return loadDb().audit_logs;
}

export function localRegenerateAllTickets(): void {
  requireRole(['admin']);
  const db = loadDb();
  db.claims = [];
  db.called_numbers = [];
  db.tickets = generateTicketPool(db.session.id, db.session.max_participants);
  db.session.status = 'upcoming';
  db.session.current_number = null;
  db.session.call_count = 0;
  db.session.started_at = null;
  db.session.ended_at = null;
  db.session.updated_at = new Date().toISOString();
  addAudit(db, 'tickets_regenerated', { count: db.session.max_participants });
  saveDb(db);
  emitUpdate('all');
}

export function localResetGame(regenerateTickets: boolean): void {
  requireRole(['admin']);
  const db = loadDb();
  db.claims = [];
  db.called_numbers = [];
  if (regenerateTickets) {
    db.tickets = generateTicketPool(db.session.id, db.session.max_participants);
  }
  db.session.status = 'upcoming';
  db.session.current_number = null;
  db.session.call_count = 0;
  db.session.started_at = null;
  db.session.ended_at = null;
  db.session.updated_at = new Date().toISOString();
  addAudit(db, 'game_reset', { regenerate_tickets: regenerateTickets });
  saveDb(db);
  emitUpdate('all');
}

export function subscribeLocalUpdates(
  cb: (event: { type: string; payload?: Record<string, unknown> }) => void
): () => void {
  const onLocal = (e: Event) => {
    const detail = (e as CustomEvent<{ type: string; payload?: Record<string, unknown> }>).detail;
    cb(detail ?? { type: 'summary' });
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.localDb) {
      cb({ type: 'summary' });
    }
  };
  const ch = getChannel();
  const onMessage = (e: MessageEvent) => {
    cb(e.data ?? { type: 'summary' });
  };

  window.addEventListener('mct-tambola-local-update', onLocal);
  window.addEventListener('storage', onStorage);
  ch?.addEventListener('message', onMessage);

  return () => {
    window.removeEventListener('mct-tambola-local-update', onLocal);
    window.removeEventListener('storage', onStorage);
    ch?.removeEventListener('message', onMessage);
  };
}
