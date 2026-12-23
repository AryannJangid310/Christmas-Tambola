import { NUMBER_NICKNAMES } from './constants';

let audioCtx: AudioContext | null = null;
let bgMasterGain: GainNode | null = null;
let bgTimer: number | null = null;
let bgNoteIndex = 0;
let bgIsPlaying = false;

const BG_NORMAL_GAIN = 0.22;
const BG_DUCKED_GAIN = 0.05;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

// Note frequencies for a cozy celesta / music-box holiday loop
const N = {
  REST: 0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

/** Gentle medley: "Jingle Bells" chorus + "We Wish You a Merry Christmas" (in beats) */
const HOLIDAY_MELODY: Array<{ freq: number; bass: number; beats: number }> = [
  // Jingle bells, jingle bells, jingle all the way
  { freq: N.E5, bass: N.C4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 2 },
  { freq: N.E5, bass: N.C4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 2 },
  { freq: N.E5, bass: N.C4, beats: 1 },
  { freq: N.G5, bass: 0, beats: 1 },
  { freq: N.C5, bass: 0, beats: 1.5 },
  { freq: N.D5, bass: 0, beats: 0.5 },
  { freq: N.E5, bass: N.C4, beats: 3 },
  { freq: N.REST, bass: 0, beats: 1 },

  // Oh what fun it is to ride
  { freq: N.F5, bass: N.F4, beats: 1 },
  { freq: N.F5, bass: 0, beats: 1 },
  { freq: N.F5, bass: 0, beats: 1.5 },
  { freq: N.F5, bass: 0, beats: 0.5 },
  { freq: N.F5, bass: N.C4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 0.5 },
  { freq: N.E5, bass: 0, beats: 0.5 },
  // In a one-horse open sleigh
  { freq: N.E5, bass: N.G4, beats: 1 },
  { freq: N.D5, bass: 0, beats: 1 },
  { freq: N.D5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.D5, bass: N.G4, beats: 2 },
  { freq: N.G5, bass: 0, beats: 2 },

  // Repeat motif resolving home
  { freq: N.E5, bass: N.C4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 2 },
  { freq: N.E5, bass: N.C4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 2 },
  { freq: N.E5, bass: N.C4, beats: 1 },
  { freq: N.G5, bass: 0, beats: 1 },
  { freq: N.C5, bass: 0, beats: 1.5 },
  { freq: N.D5, bass: 0, beats: 0.5 },
  { freq: N.E5, bass: N.C4, beats: 3 },
  { freq: N.REST, bass: 0, beats: 1 },

  { freq: N.F5, bass: N.F4, beats: 1 },
  { freq: N.F5, bass: 0, beats: 1 },
  { freq: N.F5, bass: 0, beats: 1.5 },
  { freq: N.F5, bass: 0, beats: 0.5 },
  { freq: N.F5, bass: N.C4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.E5, bass: 0, beats: 1 },
  { freq: N.G5, bass: N.G4, beats: 1 },
  { freq: N.G5, bass: 0, beats: 1 },
  { freq: N.F5, bass: 0, beats: 1 },
  { freq: N.D5, bass: 0, beats: 1 },
  { freq: N.C5, bass: N.C4, beats: 3.5 },
  { freq: N.REST, bass: 0, beats: 1.5 },

  // We Wish You a Merry Christmas (soft interlude)
  { freq: N.G4, bass: N.C4, beats: 1 },
  { freq: N.C5, bass: N.C4, beats: 1 },
  { freq: N.C5, bass: 0, beats: 0.5 },
  { freq: N.D5, bass: 0, beats: 0.5 },
  { freq: N.C5, bass: 0, beats: 0.5 },
  { freq: N.B4, bass: 0, beats: 0.5 },
  { freq: N.A4, bass: N.F4, beats: 1 },
  { freq: N.A4, bass: 0, beats: 1 },
  { freq: N.A4, bass: 0, beats: 1 },
  { freq: N.D5, bass: N.G4, beats: 1 },
  { freq: N.D5, bass: 0, beats: 0.5 },
  { freq: N.E5, bass: 0, beats: 0.5 },
  { freq: N.D5, bass: 0, beats: 0.5 },
  { freq: N.C5, bass: 0, beats: 0.5 },
  { freq: N.B4, bass: N.G4, beats: 1 },
  { freq: N.G4, bass: 0, beats: 1 },
  { freq: N.G4, bass: 0, beats: 1 },
  { freq: N.E5, bass: N.A4, beats: 1 },
  { freq: N.E5, bass: 0, beats: 0.5 },
  { freq: N.F5, bass: 0, beats: 0.5 },
  { freq: N.E5, bass: 0, beats: 0.5 },
  { freq: N.D5, bass: 0, beats: 0.5 },
  { freq: N.C5, bass: N.F4, beats: 1 },
  { freq: N.A4, bass: 0, beats: 1 },
  { freq: N.G4, bass: 0, beats: 0.5 },
  { freq: N.G4, bass: 0, beats: 0.5 },
  { freq: N.A4, bass: N.G4, beats: 1 },
  { freq: N.D5, bass: 0, beats: 1 },
  { freq: N.B4, bass: 0, beats: 1 },
  { freq: N.C5, bass: N.C4, beats: 3 },
  { freq: N.REST, bass: 0, beats: 2 },
];

function playMusicBoxNote(ctx: AudioContext, dest: AudioNode, freq: number, durationSec: number, gainPeak: number): void {
  if (freq <= 0) return;
  const now = ctx.currentTime;

  // Main warm sine chime
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(durationSec * 1.45, 0.35));
  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + Math.max(durationSec * 1.5, 0.4));

  // Gentle music-box harmonic shimmer (2x octave overtone)
  const over = ctx.createOscillator();
  const oGain = ctx.createGain();
  over.type = 'triangle';
  over.frequency.setValueAtTime(freq * 2, now);
  oGain.gain.setValueAtTime(0.0001, now);
  oGain.gain.exponentialRampToValueAtTime(gainPeak * 0.18, now + 0.015);
  oGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(durationSec * 0.85, 0.4));
  over.connect(oGain);
  oGain.connect(dest);
  over.start(now);
  over.stop(now + Math.min(durationSec * 0.9, 0.45));
}

function scheduleNextBgNote(): void {
  if (!bgIsPlaying) return;
  const ctx = getCtx();
  if (!ctx || !bgMasterGain) return;

  const beatMs = 340; // ~176 BPM gentle music-box feel (relaxed phrasing)
  const step = HOLIDAY_MELODY[bgNoteIndex % HOLIDAY_MELODY.length];
  bgNoteIndex++;

  const durSec = (step.beats * beatMs) / 1000;
  playMusicBoxNote(ctx, bgMasterGain, step.freq, durSec, 0.16);
  if (step.bass > 0) {
    playMusicBoxNote(ctx, bgMasterGain, step.bass, durSec * 2.1, 0.085);
  }

  bgTimer = window.setTimeout(scheduleNextBgNote, step.beats * beatMs);
}

/** Starts soft looping festive Christmas background music (requires user interaction) */
export function startBackgroundMusic(): void {
  if (bgIsPlaying) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (!bgMasterGain) {
    bgMasterGain = ctx.createGain();
    bgMasterGain.gain.setValueAtTime(BG_NORMAL_GAIN, ctx.currentTime);
    bgMasterGain.connect(ctx.destination);
  } else {
    bgMasterGain.gain.cancelScheduledValues(ctx.currentTime);
    bgMasterGain.gain.setTargetAtTime(BG_NORMAL_GAIN, ctx.currentTime, 0.2);
  }

  bgIsPlaying = true;
  scheduleNextBgNote();
}

/** Stops the festive background music cleanly */
export function stopBackgroundMusic(): void {
  bgIsPlaying = false;
  if (bgTimer !== null) {
    window.clearTimeout(bgTimer);
    bgTimer = null;
  }
  if (audioCtx && bgMasterGain) {
    bgMasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgMasterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.12);
  }
}

/** Smoothly lowers background music volume briefly while a number is spoken */
export function duckBackgroundMusic(durationMs = 2400): void {
  if (!bgIsPlaying || !audioCtx || !bgMasterGain) return;
  const now = audioCtx.currentTime;
  bgMasterGain.gain.cancelScheduledValues(now);
  bgMasterGain.gain.setTargetAtTime(BG_DUCKED_GAIN, now, 0.08);
  bgMasterGain.gain.setTargetAtTime(BG_NORMAL_GAIN, now + durationMs / 1000, 0.35);
}

/** Gentle festive sleigh bell chime played when a new number is called */
export function playNumberChime(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freqs = [1046.5, 1318.5]; // C6 -> E6 bright chime
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + idx * 0.08);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.08);
    osc.stop(now + idx * 0.08 + 0.45);
  });
}

/** Celebratory Christmas triad chord for verified winners */
export function playWinnerFanfare(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  duckBackgroundMusic(3000);
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.09 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.09);
    osc.stop(now + idx * 0.09 + 0.75);
  });
}

/** Soft click when marking a number on a ticket */
export function playMarkTick(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(620, now);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

/**
 * Calls out a newly revealed number using Web Speech API (with optional
 * playful Tambola nickname and automatic background music ducking).
 */
export function speakNumber(num: number, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    duckBackgroundMusic(2800);
    window.speechSynthesis.cancel();

    const rawNick = NUMBER_NICKNAMES[num]?.replace(/[^\w\s,'!-]/g, '').trim();
    const digits = num >= 10 ? `${String(num)[0]}, ${String(num)[1]}` : `single number ${num}`;
    const phrase = rawNick
      ? `Number ${num}. ${rawNick}.`
      : `Number ${num}. ${digits}.`;

    const utter = new SpeechSynthesisUtterance(phrase);
    utter.rate = 0.94;
    utter.pitch = 1.04;
    utter.volume = 1;

    // Pick a crisp English voice if available (prefer en-IN, fallback en-GB/en-US)
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) {
      utter.voice = preferred;
      utter.lang = preferred.lang;
    } else {
      utter.lang = 'en-IN';
    }

    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}
