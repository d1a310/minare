// High-volume, piercing commercial restaurant buzzer-alarm & gentle guest ping engine
// Tuned to 2.4–3.4 kHz (peak human ear & phone speaker loudness sensitivity) with hard limiter.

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

function createLoudnessCurve(): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const drive = 3.2;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

/**
 * Plays a piercing, impossible-to-ignore commercial kitchen buzzer/siren burst
 * maximized at 0 dBFS in the 2.4–3.4 kHz peak phone-speaker band.
 */
export function playWaiterChime(force = false): void {
  if (typeof window === "undefined") return;
  const nowMs = Date.now();
  if (!force && nowMs - lastBurstAt < 1100) return;
  lastBurstAt = nowMs;

  // Heavy urgent vibration burst on Android phones/tablets
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([300, 70, 300, 70, 420]);
    }
  } catch {
    // Ignore unsupported vibration
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const schedulePiercingAlarm = () => {
    try {
      const now = ctx.currentTime + 0.01;

      // Soft-clipping saturator + brickwall compressor pushes small mobile speakers to max loudness
      const shaper = ctx.createWaveShaper();
      shaper.curve = createLoudnessCurve();
      shaper.oversample = "2x";

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, now);
      compressor.knee.setValueAtTime(6, now);
      compressor.ratio.setValueAtTime(16, now);
      compressor.attack.setValueAtTime(0.001, now);
      compressor.release.setValueAtTime(0.08, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.0, now);

      shaper.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      // 4 urgent dissonant dual-tone alarm pulses (BEEP-BEEP-BEEP-SCREAM!)
      const pulses = [
        { f1: 2550, f2: 3120, sub: 1275, start: 0.0, dur: 0.19 },
        { f1: 3350, f2: 2820, sub: 1675, start: 0.23, dur: 0.19 },
        { f1: 2550, f2: 3120, sub: 1275, start: 0.46, dur: 0.19 },
        { f1: 3420, f2: 2680, sub: 1710, start: 0.69, dur: 0.46, sweep: true },
      ];

      for (const p of pulses) {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const oscSub = ctx.createOscillator();
        const env = ctx.createGain();
        const mix2 = ctx.createGain();
        const mixSub = ctx.createGain();

        osc1.type = "square";
        osc1.frequency.setValueAtTime(p.f1, now + p.start);

        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(p.f2, now + p.start);
        mix2.gain.setValueAtTime(0.72, now + p.start);

        oscSub.type = "square";
        oscSub.frequency.setValueAtTime(p.sub, now + p.start);
        mixSub.gain.setValueAtTime(0.45, now + p.start);

        // Urgent siren warble on the final held pulse
        if (p.sweep) {
          osc1.frequency.linearRampToValueAtTime(2480, now + p.start + 0.15);
          osc1.frequency.linearRampToValueAtTime(3480, now + p.start + 0.30);
          osc1.frequency.linearRampToValueAtTime(2600, now + p.start + 0.45);
          osc2.frequency.linearRampToValueAtTime(3380, now + p.start + 0.22);
          osc2.frequency.linearRampToValueAtTime(2520, now + p.start + 0.45);
        }

        // Instant sharp attack, full sustained hold, crisp release
        env.gain.setValueAtTime(0.001, now + p.start);
        env.gain.linearRampToValueAtTime(1.0, now + p.start + 0.008);
        env.gain.setValueAtTime(1.0, now + p.start + p.dur - 0.02);
        env.gain.linearRampToValueAtTime(0.001, now + p.start + p.dur);

        osc1.connect(env);
        osc2.connect(mix2);
        mix2.connect(env);
        oscSub.connect(mixSub);
        mixSub.connect(env);
        env.connect(shaper);

        const stopAt = now + p.start + p.dur + 0.02;
        osc1.start(now + p.start);
        osc2.start(now + p.start);
        oscSub.start(now + p.start);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        oscSub.stop(stopAt);
      }
    } catch {
      // Ignore audio scheduling errors
    }
  };

  if (ctx.state === "suspended") {
    void ctx.resume().then(schedulePiercingAlarm).catch(() => {});
  } else {
    schedulePiercingAlarm();
  }
}

/**
 * Repeats the piercing restaurant buzzer every 2.2 seconds until stopWaiterAlarmLoop() is called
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
  }, 2200);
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
