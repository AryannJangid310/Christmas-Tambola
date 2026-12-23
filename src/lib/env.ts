const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const forceLocal = (import.meta.env.VITE_FORCE_LOCAL_MODE as string | undefined)?.toLowerCase() === 'true';

export const APP_ENV = {
  supabaseUrl,
  supabaseAnonKey,
  sessionId:
    (import.meta.env.VITE_GAME_SESSION_ID as string | undefined)?.trim() ||
    '00000000-0000-4000-8000-000000002026',
  organizationName:
    (import.meta.env.VITE_ORGANIZATION_NAME as string | undefined)?.trim() || 'Holiday Gala 2026',
  defaultEmailDomain:
    (import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN as string | undefined)?.trim() || 'company.com',
  defaultMaxPlayers: 50,
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey && !forceLocal),
};

export const STORAGE_KEYS = {
  playerToken: 'mct_tambola_player_token_v2',
  reducedMotion: 'mct_tambola_reduced_motion_v1',
  soundMuted: 'mct_tambola_sound_muted_v1',
  speechEnabled: 'mct_tambola_speech_enabled_v1',
  bgMusicEnabled: 'mct_tambola_bg_music_v1',
  localDb: 'mct_tambola_local_db_v3',
  localStaffSession: 'mct_tambola_local_staff_v1',
  autoMark: 'mct_tambola_auto_mark_v1',
} as const;
