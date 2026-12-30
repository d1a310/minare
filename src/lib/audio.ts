// Mobile-safe hospitality concierge bell (iOS Safari + Android Chrome + Desktop)
let sharedAudioCtx: AudioContext | null = null;
let unlocked = false;
let lastChimeAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Must be invoked inside a synchronous user gesture (click / pointerdown / touchstart)
 * so iOS Safari and Android Chrome allow future async Realtime waiter call chimes.
 */
export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    if (!unlocked) {
      // Standard iOS Safari silent buffer unlock
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      unlocked = true;
    }
  } catch {
    // Ignore restricted environments
  }
}

/**
 * Plays a clear, warm, audible 2-chime concierge bell + mobile vibration.
 */
export function playWaiterChime(): void {
  if (typeof window === "undefined") return;
  const nowMs = Date.now();
  if (nowMs - lastChimeAt < 900) return;
  lastChimeAt = nowMs;

  // Haptic feedback on Android phones
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([180, 90, 220]);
    }
  } catch {
    // Ignore unsupported vibration
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const scheduleBell = () => {
    try {
      const now = ctx.currentTime + 0.01;
      // Two warm bell strikes (A5 -> E6) with harmonic overtone for phone speakers
      const strikes = [
        { freq: 880, overtone: 1760, delay: 0 },
        { freq: 1318.5, overtone: 2637, delay: 0.18 },
      ];

      for (const s of strikes) {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(s.freq, now + s.delay);

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(s.overtone, now + s.delay);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.setValueAtTime(0.35, now + s.delay);

        gain.gain.setValueAtTime(0.0001, now + s.delay);
        gain.gain.exponentialRampToValueAtTime(0.45, now + s.delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + s.delay + 0.85);

        osc1.connect(gain);
        osc2.connect(overtoneGain);
        overtoneGain.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now + s.delay);
        osc2.start(now + s.delay);
        osc1.stop(now + s.delay + 0.9);
        osc2.stop(now + s.delay + 0.9);
      }
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === "suspended") {
    void ctx.resume().then(scheduleBell).catch(() => {});
  } else {
    scheduleBell();
  }
}

/**
 * Gentle, refined confirmation ping + soft haptic for the guest's phone
 * when their waiter acknowledges, prepares, or completes their request.
 */
export function playGuestStatusPing(): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([50, 45, 75]);
    }
  } catch {
    // Ignore unsupported vibration
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const schedulePing = () => {
    try {
      const now = ctx.currentTime + 0.01;
      const notes = [
        { freq: 659.25, delay: 0 }, // E5
        { freq: 987.77, delay: 0.11 }, // B5
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.delay);
        gain.gain.setValueAtTime(0.0001, now + n.delay);
        gain.gain.exponentialRampToValueAtTime(0.22, now + n.delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.delay);
        osc.stop(now + n.delay + 0.48);
      }
    } catch {
      // Ignore audio errors
    }
  };

  if (ctx.state === "suspended") {
    void ctx.resume().then(schedulePing).catch(() => {});
  } else {
    schedulePing();
  }
}
