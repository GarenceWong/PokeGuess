let _ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!_ctx) _ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (_ctx.state === 'suspended') _ctx.resume();
  return _ctx;
}

function note(
  freq: number,
  offset: number,
  dur: number,
  vol = 0.2,
  type: OscillatorType = 'sine',
) {
  try {
    const c = getCtx();
    const osc  = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = type;
    osc.frequency.value = freq;
    const t = c.currentTime + offset;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch {}
}

export const sounds = {
  correct() {
    note(523.25, 0,    0.10);
    note(659.25, 0.09, 0.10);
    note(783.99, 0.18, 0.24);
  },
  wrong() {
    note(220, 0,    0.08, 0.18, 'sawtooth');
    note(165, 0.09, 0.22, 0.18, 'sawtooth');
  },
  streak() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      note(f, i * 0.075, 0.15, 0.16),
    );
  },
  select() {
    note(880, 0, 0.055, 0.07, 'triangle');
  },
  next() {
    note(660, 0, 0.08, 0.11, 'triangle');
  },
  gameOver(won: boolean) {
    if (won) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        note(f, i * 0.1, 0.22, 0.14),
      );
    } else {
      note(392.00, 0.00, 0.16, 0.14);
      note(349.23, 0.16, 0.16, 0.14);
      note(311.13, 0.32, 0.32, 0.14);
    }
  },
};
