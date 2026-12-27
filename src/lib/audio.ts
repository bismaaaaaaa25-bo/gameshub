import { loadArcadeState, saveMuted } from './storage';

let audioCtx: AudioContext | null = null;
let mutedState = false;

try {
  mutedState = loadArcadeState().muted;
} catch {
  mutedState = false;
}

function getContext(): AudioContext | null {
  if (mutedState || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isMuted(): boolean {
  return mutedState;
}

export function setMuted(muted: boolean): void {
  mutedState = muted;
  saveMuted(muted);
}

export function toggleMuted(): boolean {
  setMuted(!mutedState);
  if (!mutedState) {
    playTone(520, 0.06, 'sine', 0.04);
  }
  return mutedState;
}

export function playTone(
  freq: number,
  duration = 0.08,
  type: OscillatorType = 'sine',
  volume = 0.05,
  endFreq?: number
): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export const sfx = {
  click: () => playTone(460, 0.045, 'sine', 0.03, 520),
  move: () => playTone(320, 0.04, 'triangle', 0.035, 360),
  flip: () => playTone(400, 0.06, 'triangle', 0.035, 620),
  score: () => {
    playTone(540, 0.07, 'sine', 0.045);
    setTimeout(() => playTone(760, 0.09, 'sine', 0.04), 55);
  },
  pop: () => playTone(280, 0.06, 'sine', 0.05, 580),
  hit: () => playTone(180, 0.07, 'square', 0.025, 95),
  error: () => playTone(210, 0.14, 'sawtooth', 0.03, 140),
  win: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.14, 'triangle', 0.045), i * 70);
    });
  },
  lose: () => {
    [320, 260, 196].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.16, 'triangle', 0.04), i * 85);
    });
  },
  simon: (index: number) => {
    const freqs = [329.63, 261.63, 392.0, 523.25];
    playTone(freqs[index % freqs.length], 0.22, 'sine', 0.06);
  },
};
