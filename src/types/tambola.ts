export type AppRole = 'admin' | 'host';

export type GameStatus = 'upcoming' | 'live' | 'paused' | 'completed';

export type ClaimStatus = 'pending' | 'verified' | 'rejected';

export type PrizeRuleKey =
  | 'early_five'
  | 'top_line'
  | 'middle_line'
  | 'bottom_line'
  | 'full_house';

export type TambolaCell = number | null;
/** 3 rows x 9 columns authentic Indian Tambola grid */
export type TambolaGrid = [
  TambolaCell[],
  TambolaCell[],
  TambolaCell[]
];

export interface GameSession {
  id: string;
  title: string;
  organization_name: string;
  subtitle: string;
  scheduled_at: string;
  status: GameStatus;
  max_participants: number;
  allow_tie_winners: boolean;
  auto_approve_valid_claims: boolean;
  current_number: number | null;
  call_count: number;
  started_at: string | null;
  ended_at: string | null;
  updated_at: string;
}

export interface PrizeCategory {
  id: string;
  session_id: string;
  rule_key: PrizeRuleKey;
  name: string;
  short_label: string;
  description: string;
  prize_label: string;
  prize_value_inr: number;
  max_winners: number;
  display_order: number;
  is_enabled: boolean;
  verified_count?: number;
  pending_count?: number;
}

export interface CalledNumberEntry {
  number: number;
  sequence_no: number;
  called_at: string;
}

export interface WinnerEntry {
  claim_id: string;
  category_id: string;
  category_name: string;
  rule_key: PrizeRuleKey;
  prize_label: string;
  prize_value_inr: number;
  winner_name: string;
  slot_number: number;
  ticket_code: string;
  winning_number: number | null;
  claimed_at_sequence: number;
  matched_numbers: number[];
  claimed_at: string;
}

export interface PublicEventSummary {
  session: GameSession;
  total_tickets: number;
  claimed_count: number;
  available_count: number;
  categories: PrizeCategory[];
  called_numbers: CalledNumberEntry[];
  winners: WinnerEntry[];
}

export interface TicketRecord {
  id: string;
  slot_number: number;
  ticket_code: string;
  player_name: string;
  grid: TambolaGrid;
  numbers: number[];
  issued_at: string;
  claimed_at: string | null;
}

export interface TicketAdminRecord {
  id: string;
  slot_number: number;
  ticket_code: string;
  player_name: string | null;
  grid: TambolaGrid;
  numbers: number[];
  is_claimed: boolean;
  is_active: boolean;
  issued_at: string;
  claimed_at: string | null;
}

export interface PlayerClaimSummary {
  id: string;
  category_id: string;
  status: ClaimStatus;
  validation_reason: string;
  winning_number: number | null;
  claimed_at: string;
}

export interface PlayerSessionData {
  access_token?: string;
  ticket: TicketRecord;
  my_claims: PlayerClaimSummary[];
}

export interface ClaimSubmitResult {
  claim_id: string;
  status: ClaimStatus;
  valid: boolean;
  reason: string;
  category_name: string;
  prize_label: string;
  matched_numbers: number[];
  winning_number: number | null;
}

export interface ClaimAdminRecord {
  id: string;
  category_id: string;
  category_name: string;
  rule_key: PrizeRuleKey;
  player_name: string;
  slot_number: number;
  ticket_code: string;
  ticket_grid: TambolaGrid;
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

export interface AuditLogEntry {
  id: string;
  session_id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
}

export interface SettingsUpdatePayload {
  title: string;
  organization_name: string;
  subtitle: string;
  scheduled_at: string;
  max_participants: number;
  allow_tie_winners: boolean;
  auto_approve_valid_claims: boolean;
}
