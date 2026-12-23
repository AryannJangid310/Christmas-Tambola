import { APP_ENV } from '../lib/env';
import { getSupabaseClient } from './supabaseClient';
import {
  getLocalStaffUser,
  localCallNextNumber,
  localCallSpecificNumber,
  localFindTicketByCode,
  localGetAdminClaims,
  localGetAdminTickets,
  localGetAuditLogs,
  localGetPublicSummary,
  localGetTicketByToken,
  localGrabRandomTicket,
  localRegenerateAllTickets,
  localReleaseTicketSlot,
  localRerollRandomTicket,
  localResetGame,
  localReviewClaim,
  localSetGameStatus,
  localStaffLogin,
  localStaffLogout,
  localSubmitClaim,
  localUndoLastNumber,
  localUpdatePlayerName,
  localUpdatePrizeCategory,
  localUpdateSettings,
  subscribeLocalUpdates,
} from './localStore';
import type {
  AppRole,
  AuditLogEntry,
  CalledNumberEntry,
  ClaimAdminRecord,
  ClaimSubmitResult,
  GameSession,
  GameStatus,
  PlayerSessionData,
  PrizeCategory,
  PublicEventSummary,
  SettingsUpdatePayload,
  StaffUser,
  TicketAdminRecord,
} from '../types/tambola';

const sessionId = APP_ENV.sessionId;
const isLiveSupabase = APP_ENV.isSupabaseConfigured;

export const tambolaService = {
  isSupabaseMode: isLiveSupabase,

  // ------------------------------------------------------------------
  // PUBLIC SUMMARY
  // ------------------------------------------------------------------
  async getPublicSummary(): Promise<PublicEventSummary> {
    if (!isLiveSupabase) return localGetPublicSummary();

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('get_public_event_summary', {
      p_session_id: sessionId,
    });
    if (error) throw new Error(error.message);
    return data as PublicEventSummary;
  },

  // ------------------------------------------------------------------
  // INSTANT RANDOM TICKET ACCESS (NO REGISTRATION)
  // ------------------------------------------------------------------
  async grabRandomTicket(playerName?: string): Promise<PlayerSessionData> {
    if (!isLiveSupabase) return localGrabRandomTicket(playerName);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('grab_random_ticket', {
      p_session_id: sessionId,
      p_player_name: playerName ?? null,
    });
    if (error) throw new Error(error.message);
    return { ...(data as PlayerSessionData), my_claims: [] };
  },

  async rerollRandomTicket(accessToken: string, playerName?: string): Promise<PlayerSessionData> {
    if (!isLiveSupabase) return localRerollRandomTicket(accessToken, playerName);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('reroll_random_ticket', {
      p_access_token: accessToken,
      p_player_name: playerName ?? null,
    });
    if (error) throw new Error(error.message);
    return { ...(data as PlayerSessionData), access_token: accessToken };
  },

  async updatePlayerName(accessToken: string, playerName: string): Promise<PlayerSessionData> {
    if (!isLiveSupabase) return localUpdatePlayerName(accessToken, playerName);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('update_ticket_player_name', {
      p_access_token: accessToken,
      p_player_name: playerName,
    });
    if (error) throw new Error(error.message);
    return { ...(data as PlayerSessionData), access_token: accessToken };
  },

  async getTicketByToken(token: string): Promise<PlayerSessionData | null> {
    if (!isLiveSupabase) return localGetTicketByToken(token);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('get_ticket_by_token', {
      p_access_token: token,
    });
    if (error) throw new Error(error.message);
    if (!data) return null;
    return { ...(data as PlayerSessionData), access_token: token };
  },

  async findTicketByCode(query: string): Promise<PlayerSessionData> {
    if (!isLiveSupabase) return localFindTicketByCode(query);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('find_ticket_by_code', {
      p_session_id: sessionId,
      p_query: query,
    });
    if (error) throw new Error(error.message);
    return data as PlayerSessionData;
  },

  async submitClaim(accessToken: string, categoryId: string): Promise<ClaimSubmitResult> {
    if (!isLiveSupabase) return localSubmitClaim(accessToken, categoryId);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('submit_claim', {
      p_access_token: accessToken,
      p_category_id: categoryId,
    });
    if (error) throw new Error(error.message);
    return data as ClaimSubmitResult;
  },

  // ------------------------------------------------------------------
  // STAFF AUTH (ADMIN & HOST)
  // ------------------------------------------------------------------
  async getCurrentStaffUser(): Promise<StaffUser | null> {
    if (!isLiveSupabase) return getLocalStaffUser();

    const supabase = getSupabaseClient();
    const { data: userRes } = await supabase.auth.getUser();
    if (!userRes.user) return null;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', userRes.user.id)
      .single();

    if (error || !profile || !profile.is_active) return null;
    return {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role as AppRole,
    };
  },

  async staffLogin(email: string, password: string): Promise<StaffUser> {
    if (!isLiveSupabase) return localStaffLogin(email, password);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      throw new Error(error?.message || 'Unable to sign in.');
    }
    const { data: profile, error: pErr } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', data.user.id)
      .single();

    if (pErr || !profile || !profile.is_active) {
      await supabase.auth.signOut();
      const detail = pErr
        ? ` (${pErr.message})`
        : !profile
          ? ' (No profile row found for this user)'
          : ' (Profile is marked inactive)';
      throw new Error(`This account does not have an active Host or Admin role.${detail}`);
    }
    return {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role as AppRole,
    };
  },

  async staffLogout(): Promise<void> {
    if (!isLiveSupabase) {
      localStaffLogout();
      return;
    }
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
  },

  // ------------------------------------------------------------------
  // HOST & ADMIN GAME OPERATIONS
  // ------------------------------------------------------------------
  async setGameStatus(status: GameStatus): Promise<GameSession> {
    if (!isLiveSupabase) return localSetGameStatus(status);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('host_set_game_status', {
      p_session_id: sessionId,
      p_status: status,
    });
    if (error) throw new Error(error.message);
    return data as GameSession;
  },

  async callNextNumber(): Promise<CalledNumberEntry> {
    if (!isLiveSupabase) return localCallNextNumber();

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('call_next_number', {
      p_session_id: sessionId,
    });
    if (error) throw new Error(error.message);
    return data as CalledNumberEntry;
  },

  async callSpecificNumber(num: number): Promise<CalledNumberEntry> {
    if (!isLiveSupabase) return localCallSpecificNumber(num);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('call_specific_number', {
      p_session_id: sessionId,
      p_number: num,
    });
    if (error) throw new Error(error.message);
    return data as CalledNumberEntry;
  },

  async undoLastNumber(): Promise<void> {
    if (!isLiveSupabase) {
      localUndoLastNumber();
      return;
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc('undo_last_number', {
      p_session_id: sessionId,
    });
    if (error) throw new Error(error.message);
  },

  async getAdminTickets(): Promise<TicketAdminRecord[]> {
    if (!isLiveSupabase) return localGetAdminTickets();

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('admin_get_tickets', {
      p_session_id: sessionId,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as TicketAdminRecord[];
  },

  async releaseTicketSlot(ticketId: string): Promise<void> {
    if (!isLiveSupabase) {
      localReleaseTicketSlot(ticketId);
      return;
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('tickets')
      .update({ is_claimed: false, player_name: null, claimed_at: null, access_token_hash: null })
      .eq('id', ticketId);
    if (error) throw new Error(error.message);
  },

  async regenerateAllTickets(): Promise<void> {
    if (!isLiveSupabase) {
      localRegenerateAllTickets();
      return;
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc('admin_reset_game', {
      p_session_id: sessionId,
      p_regenerate_tickets: true,
    });
    if (error) throw new Error(error.message);
  },

  async getAdminClaims(): Promise<ClaimAdminRecord[]> {
    if (!isLiveSupabase) return localGetAdminClaims();

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('admin_get_claims', {
      p_session_id: sessionId,
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as ClaimAdminRecord[];
  },

  async reviewClaim(
    claimId: string,
    decision: 'verified' | 'rejected',
    notes?: string
  ): Promise<void> {
    if (!isLiveSupabase) {
      localReviewClaim(claimId, decision, notes);
      return;
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc('admin_review_claim', {
      p_claim_id: claimId,
      p_decision: decision,
      p_notes: notes ?? null,
    });
    if (error) throw new Error(error.message);
  },

  async updateSettings(payload: SettingsUpdatePayload): Promise<GameSession> {
    if (!isLiveSupabase) return localUpdateSettings(payload);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('game_sessions')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', sessionId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GameSession;
  },

  async updatePrizeCategory(category: PrizeCategory): Promise<PrizeCategory> {
    if (!isLiveSupabase) return localUpdatePrizeCategory(category);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('prize_categories')
      .update({
        name: category.name,
        short_label: category.short_label,
        description: category.description,
        prize_label: category.prize_label,
        prize_value_inr: category.prize_value_inr,
        max_winners: category.max_winners,
        display_order: category.display_order,
        is_enabled: category.is_enabled,
        updated_at: new Date().toISOString(),
      })
      .eq('id', category.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PrizeCategory;
  },

  async getAuditLogs(): Promise<AuditLogEntry[]> {
    if (!isLiveSupabase) return localGetAuditLogs();

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(150);
    if (error) throw new Error(error.message);
    return (data ?? []) as AuditLogEntry[];
  },

  async resetGame(regenerateTickets: boolean): Promise<void> {
    if (!isLiveSupabase) {
      localResetGame(regenerateTickets);
      return;
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc('admin_reset_game', {
      p_session_id: sessionId,
      p_regenerate_tickets: regenerateTickets,
    });
    if (error) throw new Error(error.message);
  },

  // ------------------------------------------------------------------
  // REALTIME SUBSCRIPTION
  // ------------------------------------------------------------------
  subscribeToUpdates(
    onEvent: (event: { type: string; payload?: Record<string, unknown> }) => void
  ): () => void {
    if (!isLiveSupabase) {
      return subscribeLocalUpdates(onEvent);
    }

    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`tambola-session-${sessionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_sessions', filter: `id=eq.${sessionId}` },
        () => onEvent({ type: 'summary' })
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'called_numbers', filter: `session_id=eq.${sessionId}` },
        (payload) =>
          onEvent({
            type: 'number',
            payload: {
              number: (payload.new as { number?: number }).number,
              sequence_no: (payload.new as { sequence_no?: number }).sequence_no,
            },
          })
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'called_numbers', filter: `session_id=eq.${sessionId}` },
        () => onEvent({ type: 'summary' })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'claims', filter: `session_id=eq.${sessionId}` },
        (payload) => {
          const next = payload.new as { status?: string } | undefined;
          if (next?.status === 'verified') {
            onEvent({ type: 'winner' });
          } else {
            onEvent({ type: 'summary' });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'prize_categories', filter: `session_id=eq.${sessionId}` },
        () => onEvent({ type: 'summary' })
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
