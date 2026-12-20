// Tiny WebAudio engine hum, wind and ring chime. Starts on first click/key.
export function makeAudio() {
  let ctx = null, osc = null, gain = null, muted = false;
  function start() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 70;
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass";
      filter.frequency.value = 420;
      gain = ctx.createGain(); gain.gain.value = 0.0;
      osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
    } catch { ctx = null; }
  }
  return {
    start,
    toggleMute() { muted = !muted; if (gain) gain.gain.value = 0; return muted; },
    update(throttle, speed) {
      if (!ctx || muted) return;
      osc.frequency.value = 55 + throttle * 95 + speed * 0.25;
      gain.gain.value = 0.015 + throttle * 0.035;
    },
    chime() {
      if (!ctx || muted) return;
      [880, 1318].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; o.type = "sine";
        g.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.5);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.12); o.stop(ctx.currentTime + i * 0.12 + 0.55);
      });
    },
  };
}
