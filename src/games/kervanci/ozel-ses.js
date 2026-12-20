"use strict";

window.KervanciSpecialAudio = (() => {
  let context, noise;
  function heal() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      context ||= new AudioContext();
      if (context.state === "suspended") context.resume().catch(() => {});
      const now = context.currentTime;
      for (const [index, frequency] of [523.25, 659.25, 783.99].entries()) {
        const start = now + index * .075;
        const tone = context.createOscillator();
        const gain = context.createGain();
        tone.type = "sine";
        tone.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(.065, start + .035);
        gain.gain.exponentialRampToValueAtTime(.001, start + .46);
        tone.connect(gain).connect(context.destination);
        tone.onended = () => { tone.disconnect(); gain.disconnect(); };
        tone.start(start);
        tone.stop(start + .46);
      }
    } catch { /* Audio unavailable. */ }
  }
  function play(kind) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      context ||= new AudioContext();
      if (context.state === "suspended") context.resume().catch(() => {});
      const t = context.currentTime;
      if (!noise) {
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const spin = kind === "sword";
      const impact = kind === "impact";
      const bite = kind === "bite";
      const duration = bite ? .19 : impact ? .22 : spin ? .43 : .3;
      const source = context.createBufferSource();
      source.buffer = noise;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = bite ? .8 : impact ? 1.1 : 2.4;
      filter.frequency.setValueAtTime(bite ? 1700 : impact ? 900 : spin ? 1900 : 650, t);
      filter.frequency.exponentialRampToValueAtTime(bite ? 480 : impact ? 160 : spin ? 450 : 3200, t + duration);
      const gain = context.createGain();
      gain.gain.setValueAtTime(.001, t);
      gain.gain.exponentialRampToValueAtTime(bite ? .13 : impact ? .16 : .12, t + (bite ? .008 : .025));
      if (bite) {
        gain.gain.exponentialRampToValueAtTime(.012, t + .065);
        gain.gain.exponentialRampToValueAtTime(.045, t + .09);
      }
      gain.gain.exponentialRampToValueAtTime(.001, t + duration);
      source.connect(filter).connect(gain).connect(context.destination);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
      source.start(t, Math.random() * .4);
      source.stop(t + duration);
      if (bite) return;
      const tone = context.createOscillator();
      const low = context.createGain();
      tone.type = "sine";
      tone.frequency.setValueAtTime(impact ? 150 : spin ? 310 : 220, t);
      tone.frequency.exponentialRampToValueAtTime(impact ? 55 : spin ? 175 : 460, t + duration);
      low.gain.setValueAtTime(.001, t);
      low.gain.exponentialRampToValueAtTime(impact ? .12 : .045, t + .018);
      low.gain.exponentialRampToValueAtTime(.001, t + duration);
      tone.connect(low).connect(context.destination);
      tone.onended = () => { tone.disconnect(); low.disconnect(); };
      tone.start(t);
      tone.stop(t + duration);
    } catch { /* Audio unavailable on this device. */ }
  }
  function shield() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      context ||= new AudioContext();
      if (context.state === "suspended") context.resume().catch(() => {});
      const now = context.currentTime;
      // A soft metallic attack followed by a short, rising energy shimmer.
      for (const [frequency, delay, length, volume] of [
        [220, 0, .23, .09], [660, 0, .32, .065],
        [990, .025, .38, .045], [1320, .055, .34, .025]
      ]) {
        const start = now + delay;
        const tone = context.createOscillator();
        const gain = context.createGain();
        tone.type = "sine";
        tone.frequency.setValueAtTime(frequency, start);
        tone.frequency.exponentialRampToValueAtTime(frequency * 1.06, start + length);
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + .018);
        gain.gain.exponentialRampToValueAtTime(.001, start + length);
        tone.connect(gain).connect(context.destination);
        tone.onended = () => { tone.disconnect(); gain.disconnect(); };
        tone.start(start);
        tone.stop(start + length);
      }
    } catch { /* Audio unavailable. */ }
  }
  return { play, heal, shield };
})();
