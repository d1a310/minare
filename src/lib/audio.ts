// Warm, loud, boutique-café hospitality chime & gentle guest ping engine
// Tuned to warm mid-high harmonic intervals (587–1174 Hz) with soft felt-mallet attack
// and clean DynamicsCompressor loudness boost — classy in a specialty café, impossible to miss.

let sharedAudioCtx: AudioContext | null = null;
let unlocked = false;
let lastBurstAt = 0;
let alarmLoopTimer: number | null = null;
let alarmActive = false;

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

export function isAudioUnlocked(): boolean {
  if (!sharedAudioCtx) return unlocked;
  return unlocked && sharedAudioCtx.state === "running";
}

/**
 * Must be invoked inside a synchronous user gesture (click / pointerdown / touchstart)
 * so iOS Safari and Android Chrome allow future async Realtime chimes.
 */
export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    if (!unlocked) {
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
 * Plays a single warm, full-bodied acoustic café chime note (soft felt-mallet resonance).
 * Zero harsh frequencies — pure musical warmth boosted for strong speaker projection.
 */
function playWarmCafeNote(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  freqHz: number,
  decaySec: number,
  level = 0.9
): void {
  // Warm body + gentle octave glow (no harsh metallic/inharmonic screech)
  const layers = [
    { mult: 0.5, amp: level * 0.34, dur: decaySec * 0.95 }, // Warm woody body
    { mult: 1.0, amp: level * 0.95, dur: decaySec }, // Clear musical fundamental
    { mult: 2.0, amp: level * 0.28, dur: decaySec * 0.52 }, // Soft airy sparkle
  ];

  for (const l of layers) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqHz * l.mult, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    // Smooth 10ms felt-mallet rise — polite & rounded, never clicking or piercing
    env.gain.linearRampToValueAtTime(l.amp, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + l.dur);

    osc.connect(env);
    env.connect(destination);

    osc.start(startTime);
    osc.stop(startTime + l.dur + 0.04);
  }
}

/**
 * Plays a classy, warm, full-volume 3-note boutique café reception chime
 * (F#5 -> A5 -> D6 warm lounge cadence) boosted cleanly through a compressor.
 */
export function playWaiterChime(force = false): void {
  if (typeof window === "undefined") return;
  const nowMs = Date.now();
  if (!force && nowMs - lastBurstAt < 1200) return;
  lastBurstAt = nowMs;

  // Pleasant rhythmic double-tap vibration on Android phones/tablets
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([160, 90, 220]);
    }
  } catch {
    // Ignore unsupported vibration
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const scheduleCafeChime = () => {
    try {
      const now = ctx.currentTime + 0.015;

      // Gentle low-pass filter keeps the tone silky-warm on even tinny phone speakers
      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = "lowpass";
      warmthFilter.frequency.setValueAtTime(2600, now);
      warmthFilter.Q.setValueAtTime(0.7, now);

      // Clean DynamicsCompressor projects full, loud room-filling volume without harshness
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, now);
      compressor.knee.setValueAtTime(14, now);
      compressor.ratio.setValueAtTime(8, now);
      compressor.attack.setValueAtTime(0.004, now);
      compressor.release.setValueAtTime(0.18, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.0, now);

      warmthFilter.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      // Polite, recognizable, café-friendly warm ascending triad: D5 -> F#5 -> A5 (warm resonant ring)
      playWarmCafeNote(ctx, warmthFilter, now + 0.0, 587.33, 0.78, 0.92); // D5
      playWarmCafeNote(ctx, warmthFilter, now + 0.2, 739.99, 0.85, 0.95); // F#5
      playWarmCafeNote(ctx, warmthFilter, now + 0.4, 880.0, 1.35, 1.0); // A5 warm sustained finish
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === "suspended") {
    void ctx.resume().then(scheduleCafeChime).catch(() => {});
  } else {
    scheduleCafeChime();
  }
}

/**
 * Repeats the warm café chime every 3.5 seconds until stopWaiterAlarmLoop() is called
 * (i.e. until the waiter acknowledges, starts preparing, or completes all pending calls).
 */
export function startWaiterAlarmLoop(): void {
  if (typeof window === "undefined") return;
  if (alarmActive && alarmLoopTimer !== null) return;
  alarmActive = true;
  playWaiterChime(true);
  alarmLoopTimer = window.setInterval(() => {
    if (!alarmActive) return;
    playWaiterChime(true);
  }, 3500);
}

export function stopWaiterAlarmLoop(): void {
  alarmActive = false;
  if (alarmLoopTimer !== null && typeof window !== "undefined") {
    window.clearInterval(alarmLoopTimer);
    alarmLoopTimer = null;
  }
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore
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
      navigator.vibrate([60, 45, 90]);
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
        gain.gain.exponentialRampToValueAtTime(0.32, now + n.delay + 0.015);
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
