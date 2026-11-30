// EMBER ISLE — every sound is a small WebAudio synthesis, no audio files.
// The context is created on the first user gesture, so browsers never block it.
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqStart, freqEnd, seconds, type, volume, when = 0) {
    if (!context || !master) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noiseBurst(seconds, volume, lowFreq) {
    if (!context || !master) return;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  const effects = {
    click() {
      tone(700, 500, 0.05, 'square', 0.15);
    },
    chop() {
      noiseBurst(0.09, 0.5, 900);
      tone(180, 90, 0.08, 'square', 0.25);
    },
    pickup() {
      tone(520, 880, 0.12, 'sine', 0.4);
    },
    eat() {
      tone(300, 520, 0.1, 'sine', 0.35);
      tone(420, 640, 0.1, 'sine', 0.3, 0.09);
    },
    swing() {
      noiseBurst(0.12, 0.25, 2400);
    },
    hit() {
      noiseBurst(0.1, 0.5, 1400);
      tone(220, 70, 0.12, 'sawtooth', 0.3);
    },
    hurt() {
      tone(160, 60, 0.25, 'sawtooth', 0.45);
    },
    howl() {
      tone(620, 940, 0.7, 'sawtooth', 0.12);
      tone(930, 620, 0.5, 'sawtooth', 0.08, 0.55);
    },
    craft() {
      tone(440, 440, 0.09, 'triangle', 0.35);
      tone(660, 660, 0.09, 'triangle', 0.35, 0.1);
      tone(880, 880, 0.14, 'triangle', 0.35, 0.2);
    },
    denied() {
      tone(200, 140, 0.14, 'square', 0.25);
    },
    nightfall() {
      tone(392, 392, 0.3, 'triangle', 0.3);
      tone(311, 311, 0.3, 'triangle', 0.3, 0.3);
      tone(233, 233, 0.5, 'triangle', 0.3, 0.6);
    },
    dawn() {
      tone(262, 262, 0.25, 'triangle', 0.3);
      tone(330, 330, 0.25, 'triangle', 0.3, 0.22);
      tone(392, 392, 0.25, 'triangle', 0.3, 0.44);
      tone(523, 523, 0.5, 'triangle', 0.3, 0.66);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.35, i * 0.16));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.9, 0.4, 'sawtooth', 0.22, i * 0.2));
    },
  };

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    play(name) {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      const fn = effects[name];
      if (fn) fn();
    },
  };
}
