// Synthesized sound effects, no audio files. Everything is built from
// oscillators and a short noise buffer through one AudioContext, created lazily
// on the first user gesture (browsers refuse audio before that). All methods
// are safe to call before the context exists or while muted — they no-op.
export function createAudio() {
  const audio = {
    context: null,
    master: null,
    muted: false,
    noise: null,
  };

  /** Create (or resume) the context. Call from a user gesture. */
  audio.unlock = () => {
    try {
      if (!audio.context) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        audio.context = new Ctor();
        audio.master = audio.context.createGain();
        audio.master.gain.value = 0.35;
        audio.master.connect(audio.context.destination);
        const length = Math.floor(audio.context.sampleRate * 0.4);
        audio.noise = audio.context.createBuffer(1, length, audio.context.sampleRate);
        const data = audio.noise.getChannelData(0);
        for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      }
      if (audio.context.state === 'suspended') void audio.context.resume();
    } catch {
      // No audio on this machine: the game stays silent and playable.
    }
  };

  const tone = (type, from, to, seconds, volume, when = 0) => {
    if (!audio.context || audio.muted) return;
    try {
      const start = audio.context.currentTime + when;
      const osc = audio.context.createOscillator();
      const gain = audio.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // A failed blip never stops the game.
    }
  };

  const burst = (seconds, volume, lowpass) => {
    if (!audio.context || audio.muted || !audio.noise) return;
    try {
      const start = audio.context.currentTime;
      const source = audio.context.createBufferSource();
      source.buffer = audio.noise;
      const filter = audio.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = audio.context.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(audio.master);
      source.start(start);
      source.stop(start + seconds + 0.02);
    } catch {
      // Silence is acceptable; the game is not.
    }
  };

  audio.shoot = () => tone('square', 880, 320, 0.09, 0.12);
  audio.boom = () => {
    burst(0.35, 0.5, 900);
    tone('sine', 160, 40, 0.3, 0.35);
  };
  audio.pickup = (step = 0) => {
    const base = 660 * Math.pow(1.059, Math.min(step, 12));
    tone('sine', base, base * 1.5, 0.12, 0.16);
  };
  audio.wave = () => {
    tone('triangle', 330, 330, 0.12, 0.2);
    tone('triangle', 495, 495, 0.18, 0.2, 0.12);
  };
  audio.over = () => {
    tone('sawtooth', 220, 55, 0.9, 0.2);
    tone('triangle', 110, 40, 1.0, 0.18, 0.1);
  };
  audio.click = () => tone('sine', 520, 700, 0.06, 0.12);

  /** Flip the mute flag and suspend the context while muted, so nothing hums. */
  audio.setMuted = (muted) => {
    audio.muted = muted;
    try {
      if (!audio.context) return;
      if (muted && audio.context.state === 'running') void audio.context.suspend();
      if (!muted && audio.context.state === 'suspended') void audio.context.resume();
    } catch {
      // Mute is a flag first; the context is a nicety.
    }
  };

  return audio;
}
