import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '../lib/env';
import {
  playNumberChime,
  playWinnerFanfare,
  speakNumber,
  startBackgroundMusic,
  stopBackgroundMusic,
} from '../lib/audio';
import { tambolaService } from '../services/tambolaService';
import type {
  ClaimSubmitResult,
  PlayerSessionData,
  PublicEventSummary,
  StaffUser,
} from '../types/tambola';

interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

interface TambolaContextValue {
  summary: PublicEventSummary | null;
  loading: boolean;
  error: string | null;
  playerSession: PlayerSessionData | null;
  staffUser: StaffUser | null;
  staffLoading: boolean;
  reducedMotion: boolean;
  soundMuted: boolean;
  speechEnabled: boolean;
  bgMusicEnabled: boolean;
  autoMark: boolean;
  toasts: ToastMessage[];
  lastRealtimeNumber: number | null;
  refreshSummary: () => Promise<void>;
  refreshPlayerSession: () => Promise<void>;
  grabRandomTicket: (playerName?: string) => Promise<PlayerSessionData>;
  rerollRandomTicket: (playerName?: string) => Promise<PlayerSessionData>;
  updatePlayerName: (playerName: string) => Promise<PlayerSessionData>;
  findTicketByCode: (query: string) => Promise<PlayerSessionData>;
  clearPlayerSession: () => void;
  submitClaim: (categoryId: string) => Promise<ClaimSubmitResult>;
  staffLogin: (email: string, password: string) => Promise<StaffUser>;
  staffLogout: () => Promise<void>;
  setReducedMotion: (val: boolean) => void;
  setSoundMuted: (val: boolean) => void;
  setSpeechEnabled: (val: boolean) => void;
  setBgMusicEnabled: (val: boolean) => void;
  setAutoMark: (val: boolean) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const TambolaContext = createContext<TambolaContextValue | null>(null);

function readBool(key: string, fallback: boolean): boolean {
  try {
    const val = localStorage.getItem(key);
    if (val === null) return fallback;
    return val === 'true';
  } catch {
    return fallback;
  }
}

export function TambolaProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<PublicEventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playerSession, setPlayerSession] = useState<PlayerSessionData | null>(null);
  const [staffUser, setStaffUser] = useState<StaffUser | null>({
    id: 'event-admin',
    email: 'admin@holidaygala.local',
    full_name: 'Event Organizer',
    role: 'admin',
  });
  const [staffLoading, setStaffLoading] = useState(false);
  const [lastRealtimeNumber, setLastRealtimeNumber] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [reducedMotion, setReducedMotionState] = useState(() =>
    readBool(STORAGE_KEYS.reducedMotion, Boolean(prefersReduced))
  );
  const [soundMuted, setSoundMutedState] = useState(() =>
    readBool(STORAGE_KEYS.soundMuted, false)
  );
  const [speechEnabled, setSpeechEnabledState] = useState(() =>
    readBool(STORAGE_KEYS.speechEnabled, true)
  );
  const [bgMusicEnabled, setBgMusicEnabledState] = useState(false);
  const [autoMark, setAutoMarkState] = useState(() =>
    readBool(STORAGE_KEYS.autoMark, true)
  );

  const mutedRef = useRef(soundMuted);
  mutedRef.current = soundMuted;
  const speechRef = useRef(speechEnabled);
  speechRef.current = speechEnabled;

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setReducedMotion = useCallback((val: boolean) => {
    setReducedMotionState(val);
    localStorage.setItem(STORAGE_KEYS.reducedMotion, String(val));
  }, []);

  const setSoundMuted = useCallback((val: boolean) => {
    setSoundMutedState(val);
    localStorage.setItem(STORAGE_KEYS.soundMuted, String(val));
  }, []);

  const setSpeechEnabled = useCallback((val: boolean) => {
    setSpeechEnabledState(val);
    localStorage.setItem(STORAGE_KEYS.speechEnabled, String(val));
  }, []);

  const setBgMusicEnabled = useCallback((val: boolean) => {
    setBgMusicEnabledState(val);
    localStorage.setItem(STORAGE_KEYS.bgMusicEnabled, String(val));
    if (val) startBackgroundMusic();
    else stopBackgroundMusic();
  }, []);

  useEffect(() => () => stopBackgroundMusic(), []);

  const setAutoMark = useCallback((val: boolean) => {
    setAutoMarkState(val);
    localStorage.setItem(STORAGE_KEYS.autoMark, String(val));
  }, []);

  const refreshSummary = useCallback(async () => {
    try {
      const data = await tambolaService.getPublicSummary();
      setSummary(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load event data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshPlayerSession = useCallback(async () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.playerToken);
      if (!token) {
        setPlayerSession(null);
        return;
      }
      const data = await tambolaService.getTicketByToken(token);
      if (data) {
        setPlayerSession(data);
      } else {
        localStorage.removeItem(STORAGE_KEYS.playerToken);
        setPlayerSession(null);
      }
    } catch {
      // Non-fatal on boot
    }
  }, []);

  useEffect(() => {
    void refreshSummary();
    void refreshPlayerSession();
    void (async () => {
      try {
        const staff = await tambolaService.getCurrentStaffUser();
        setStaffUser(staff);
      } finally {
        setStaffLoading(false);
      }
    })();

    const unsubscribe = tambolaService.subscribeToUpdates((evt) => {
      void refreshSummary();
      void refreshPlayerSession();

      if (evt.type === 'number' && typeof evt.payload?.number === 'number') {
        const revealedNum = evt.payload.number;
        setLastRealtimeNumber(revealedNum);
        playNumberChime(mutedRef.current);
        if (speechRef.current) {
          window.setTimeout(() => {
            speakNumber(revealedNum, speechRef.current);
          }, 260);
        }
      }
      if (evt.type === 'winner') {
        playWinnerFanfare(mutedRef.current);
        const winnerName = evt.payload?.winnerName as string | undefined;
        const categoryName = evt.payload?.categoryName as string | undefined;
        if (winnerName && categoryName) {
          pushToast({
            tone: 'success',
            title: `New Winner: ${categoryName}!`,
            description: `${winnerName} just had a verified winning claim.`,
          });
        }
      }
    });

    return unsubscribe;
  }, [refreshSummary, refreshPlayerSession, pushToast]);

  const grabRandomTicket = useCallback(
    async (playerName?: string): Promise<PlayerSessionData> => {
      const data = await tambolaService.grabRandomTicket(playerName);
      if (data.access_token) {
        localStorage.setItem(STORAGE_KEYS.playerToken, data.access_token);
      }
      setPlayerSession(data);
      await refreshSummary();
      return data;
    },
    [refreshSummary]
  );

  const rerollRandomTicket = useCallback(
    async (playerName?: string): Promise<PlayerSessionData> => {
      const token = localStorage.getItem(STORAGE_KEYS.playerToken);
      if (!token) throw new Error('No active ticket found.');
      const data = await tambolaService.rerollRandomTicket(token, playerName);
      setPlayerSession(data);
      await refreshSummary();
      return data;
    },
    [refreshSummary]
  );

  const updatePlayerName = useCallback(
    async (playerName: string): Promise<PlayerSessionData> => {
      const token = localStorage.getItem(STORAGE_KEYS.playerToken);
      if (!token) throw new Error('No active ticket found.');
      const data = await tambolaService.updatePlayerName(token, playerName);
      setPlayerSession(data);
      await refreshSummary();
      return data;
    },
    [refreshSummary]
  );

  const findTicketByCode = useCallback(
    async (query: string): Promise<PlayerSessionData> => {
      const data = await tambolaService.findTicketByCode(query);
      if (data.access_token) {
        localStorage.setItem(STORAGE_KEYS.playerToken, data.access_token);
      }
      setPlayerSession(data);
      await refreshSummary();
      return data;
    },
    [refreshSummary]
  );

  const clearPlayerSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.playerToken);
    setPlayerSession(null);
  }, []);

  const submitClaim = useCallback(
    async (categoryId: string): Promise<ClaimSubmitResult> => {
      const token = localStorage.getItem(STORAGE_KEYS.playerToken);
      if (!token) {
        throw new Error('Grab a random ticket before claiming a prize.');
      }
      const res = await tambolaService.submitClaim(token, categoryId);
      await Promise.all([refreshSummary(), refreshPlayerSession()]);
      return res;
    },
    [refreshSummary, refreshPlayerSession]
  );

  const staffLogin = useCallback(async (email: string, password: string): Promise<StaffUser> => {
    const user = await tambolaService.staffLogin(email, password);
    setStaffUser(user);
    return user;
  }, []);

  const staffLogout = useCallback(async () => {
    await tambolaService.staffLogout();
    setStaffUser(null);
  }, []);

  return (
    <TambolaContext.Provider
      value={{
        summary,
        loading,
        error,
        playerSession,
        staffUser,
        staffLoading,
        reducedMotion,
        soundMuted,
        speechEnabled,
        bgMusicEnabled,
        autoMark,
        toasts,
        lastRealtimeNumber,
        refreshSummary,
        refreshPlayerSession,
        grabRandomTicket,
        rerollRandomTicket,
        updatePlayerName,
        findTicketByCode,
        clearPlayerSession,
        submitClaim,
        staffLogin,
        staffLogout,
        setReducedMotion,
        setSoundMuted,
        setSpeechEnabled,
        setBgMusicEnabled,
        setAutoMark,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </TambolaContext.Provider>
  );
}

export function useTambola(): TambolaContextValue {
  const ctx = useContext(TambolaContext);
  if (!ctx) throw new Error('useTambola must be used within TambolaProvider');
  return ctx;
}
