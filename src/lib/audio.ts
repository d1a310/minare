// Loud, crystal-clear 5-star brass hospitality service bell & gentle guest ping engine
// Uses authentic cast-brass bell overtone ratios (1.0, 2.0, 2.76, 4.07) + DynamicsCompressor
// so it rings loudly and clearly on phone/tablet speakers while sounding rich and classy.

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
 * so iOS Safari and Android Chrome allow future async Realtime alarm loops.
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
 * Strikes a single realistic, bright, loud brass hotel/service bell note
 * with metallic clapper attack and glistening harmonic tail.
 */
function strikeBrassBell(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  fundamentalHz: number,
  decaySec: number
): void {
  // Authentic cast-brass bell partial ratios (rich, sparkling, never harsh)
  const partials = [
    { ratio: 1.0, amp: 0.95, dur: decaySec },
    { ratio: 2.0, amp: 0.62, dur: decaySec * 0.68 },
    { ratio: 2.756, amp: 0.36, dur: decaySec * 0.42 }, // Classic metallic bell shimmer
    { ratio: 4.07, amp: 0.22, dur: Math.min(0.24, decaySec * 0.22) }, // Crisp brass clapper ping
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(fundamentalHz * p.ratio, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    // Crisp 4ms hammer strike attack
    env.gain.linearRampToValueAtTime(p.amp, startTime + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + p.dur);

    osc.connect(env);
    env.connect(destination);

    osc.start(startTime);
    osc.stop(startTime + p.dur + 0.03);
  }
}

/**
 * Plays a loud, unmistakable, classy 3-strike brass reception bell ("DİNG-DİNG-DİİİNG!")
 * boosted cleanly through a DynamicsCompressor for maximum phone & tablet audibility.
 */
export function playWaiterChime(force = false): void {
  if (typeof window === "undefined") return;
  const nowMs = Date.now();
  if (!force && nowMs - lastBurstAt < 1200) return;
  lastBurstAt = nowMs;

  // Clear tactile vibration pattern on Android phones/tablets
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([200, 80, 200, 80, 320]);
    }
  } catch {
    // Ignore unsupported vibration
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const scheduleBellPhrase = () => {
    try {
      const now = ctx.currentTime + 0.015;

      // DynamicsCompressor maximizes loud clarity on mobile speakers without harsh clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, now);
      compressor.knee.setValueAtTime(10, now);
      compressor.ratio.setValueAtTime(10, now);
      compressor.attack.setValueAtTime(0.002, now);
      compressor.release.setValueAtTime(0.14, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.0, now);

      compressor.connect(master);
      master.connect(ctx.destination);

      // Radiant, loud D-major bright concierge bell cascade (D6 -> F#6 -> A6 -> sparkling D7)
      strikeBrassBell(ctx, compressor, now + 0.0, 1174.66, 0.75); // D6
      strikeBrassBell(ctx, compressor, now + 0.19, 1479.98, 0.75); // F#6
      strikeBrassBell(ctx, compressor, now + 0.38, 1760.0, 1.35); // A6 sustained ring
      strikeBrassBell(ctx, compressor, now + 0.62, 2349.32, 1.15); // D7 sparkling high bell
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === "suspended") {
    void ctx.resume().then(scheduleBellPhrase).catch(() => {});
  } else {
    scheduleBellPhrase();
  }
}

/**
 * Repeats the loud brass service bell every 2.8 seconds until stopWaiterAlarmLoop() is called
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
  }, 2800);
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
