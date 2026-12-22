let context: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!context) context = new AudioCtor();
  if (context.state === "suspended") void context.resume();
  return context;
}

export function playTone(frequency: number, duration = 0.08, gainValue = 0.04): void {
  const audio = getAudioContext();
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(gainValue, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

/**
 * Sound settings registered by nested <SoundProvider>s (see ./sound).
 * `enabled` is AND-ed across providers and `volume` is multiplied, so an
 * outer provider can mute or attenuate everything inside it.
 */
export interface SoundSettingsEntry {
  depth: number;
  enabled: boolean;
  volume: number;
}

export interface SoundSettingsRegistration {
  /** Re-read the (mutated) entry after its fields change. */
  update: () => void;
  /** Remove this entry from the registry. */
  release: () => void;
}

const settingsEntries = new Set<SoundSettingsEntry>();
let effectiveSettings: { enabled: boolean; volume: number } = { enabled: true, volume: 1 };

function recomputeSettings() {
  let enabled = true;
  let volume = 1;
  // Apply shallowest-first so deeper providers layer on top.
  for (const entry of [...settingsEntries].sort((a, b) => a.depth - b.depth)) {
    enabled = enabled && entry.enabled;
    volume *= entry.volume;
  }
  effectiveSettings = { enabled, volume };
}

export function registerSoundSettings(entry: SoundSettingsEntry): SoundSettingsRegistration {
  settingsEntries.add(entry);
  recomputeSettings();
  return {
    update: recomputeSettings,
    release: () => {
      settingsEntries.delete(entry);
      recomputeSettings();
    },
  };
}

/** Effective settings across all registered providers (used by the sound engine). */
export function getSoundSettings(): { enabled: boolean; volume: number } {
  return effectiveSettings;
}

let retainCount = 0;

/**
 * Keep the shared AudioContext alive (created/resumed) while at least one
 * consumer is mounted. Returns a release function; when the last consumer
 * releases, the context is suspended to save power. Safe outside a browser.
 */
export function retainAudioContext(): () => void {
  const audio = getAudioContext();
  if (!audio) return () => {};
  retainCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    retainCount = Math.max(0, retainCount - 1);
    if (retainCount === 0 && context && context.state === "running") {
      void context.suspend();
    }
  };
}
