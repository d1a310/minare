// Mobile-safe high-audibility restaurant alarm & guest ping engine
// Works reliably across iOS Safari, Android Chrome, iPad, and Desktop speakers.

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
 * Plays a loud, penetrating, unmistakably clear 4-strike hospitality service alarm
 * routed through a DynamicsCompressor for maximum distortion-free phone/tablet volume.
 */
export function playWaiterChime(force = false): void {
  if (typeof window === "undefined") return;
  const nowMs = Date.now();
  if (!force && nowMs - lastBurstAt < 1400) return;
  lastBurstAt = nowMs;

  // Strong tactile vibration burst on Android phones/tablets
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([260, 90, 260, 90, 380]);
    }
  } catch {
    // Ignore unsupported vibration
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const scheduleLoudAlarm = () => {
    try {
      const now = ctx.currentTime + 0.015;

      // DynamicsCompressor maximizes loudness on small mobile speakers without clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, now);
      compressor.knee.setValueAtTime(12, now);
      compressor.ratio.setValueAtTime(8, now);
      compressor.attack.setValueAtTime(0.003, now);
      compressor.release.setValueAtTime(0.15, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.95, now);

      compressor.connect(master);
      master.connect(ctx.destination);

      // Bold 4-note urgent restaurant call sequence (C6 -> E6 -> G6 -> high C7 chime)
      const strikes = [
        { freq: 1046.5, overtone: 2093.0, delay: 0.0, dur: 0.24 },
        { freq: 1318.5, overtone: 2637.0, delay: 0.14, dur: 0.24 },
        { freq: 1567.98, overtone: 3135.96, delay: 0.28, dur: 0.28 },
        { freq: 2093.0, overtone: 3135.96, delay: 0.56, dur: 0.52 },
      ];

      for (const s of strikes) {
        const oscMain = ctx.createOscillator();
        const oscBright = ctx.createOscillator();
        const oscSub = ctx.createOscillator();
        const env = ctx.createGain();
        const brightGain = ctx.createGain();
        const subGain = ctx.createGain();

        // Crisp metallic hospitality bell spectrum that cuts through café/kitchen noise
        oscMain.type = "triangle";
        oscMain.frequency.setValueAtTime(s.freq, now + s.delay);

        oscBright.type = "sawtooth";
        oscBright.frequency.setValueAtTime(s.overtone, now + s.delay);
        brightGain.gain.setValueAtTime(0.26, now + s.delay);

        oscSub.type = "square";
        oscSub.frequency.setValueAtTime(s.freq * 0.5, now + s.delay);
        subGain.gain.setValueAtTime(0.18, now + s.delay);

        env.gain.setValueAtTime(0.0001, now + s.delay);
        env.gain.exponentialRampToValueAtTime(0.9, now + s.delay + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, now + s.delay + s.dur);

        oscMain.connect(env);
        oscBright.connect(brightGain);
        brightGain.connect(env);
        oscSub.connect(subGain);
        subGain.connect(env);
        env.connect(compressor);

        oscMain.start(now + s.delay);
        oscBright.start(now + s.delay);
        oscSub.start(now + s.delay);

        const stopAt = now + s.delay + s.dur + 0.04;
        oscMain.stop(stopAt);
        oscBright.stop(stopAt);
        oscSub.stop(stopAt);
      }
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === "suspended") {
    void ctx.resume().then(scheduleLoudAlarm).catch(() => {});
  } else {
    scheduleLoudAlarm();
  }
}

/**
 * Starts a persistent repeating alarm every 3.4s until stopWaiterAlarmLoop() is called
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
  }, 3400);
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
