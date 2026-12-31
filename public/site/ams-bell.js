// The Amsterdam bell: one thumb-lever bike bell ("tring-tring"), shared by the bike lane, the game and the 3D ride.
// It is made here and played as an ordinary sound file. A phone on silent mutes sound made with Web Audio, but plays this.
const AMS_BELL = (() => {
  const RATE = 44100, LENGTH = 0.78, TAU = Math.PI * 2;
  // A metal cup does not ring in whole multiples of its note. These uneven ratios are what make it sound like metal, not a chime.
  // Each is [ratio, loudness, how fast it dies]: the high ones die first.
  const BASE = 2700, PARTS = [[1, 0.5, 8], [2.4, 0.32, 13], [3.9, 0.22, 20], [5.6, 0.14, 32]];
  // A thumb lever strikes two or three times, quickly and not evenly: when, how hard.
  const STRIKES = [[0, 1], [0.088, 0.86], [0.19, 0.7]];
  const samples = (rate = RATE) => {
    const n = Math.round(rate * LENGTH), out = new Float32Array(n); let seed = 7;
    const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; }; // the same click every time
    for (const [at, power] of STRIKES) {
      const from = Math.round(at * rate);
      for (let i = from; i < n; i++) {
        const t = (i - from) / rate; let v = 0;
        for (const [m, a, d] of PARTS) if (BASE * m < rate * 0.4) v += a * Math.exp(-t * d) * Math.sin(TAU * BASE * m * t);
        v *= Math.min(1, t / 0.002); // 2 ms fade-in, so the start does not crackle
        if (t < 0.004) v += 0.35 * noise() * (1 - t / 0.004) * Math.min(1, t / 0.0003); // the short metal click of the hammer
        out[i] += v * power;
      }
    }
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
    const fade = Math.round(rate * 0.03);
    for (let i = 0; i < n; i++) out[i] = out[i] / (peak || 1) * 0.8 * Math.min(1, (n - i) / fade);
    return out;
  };
  const wav = (rate = RATE) => {
    const s = samples(rate), b = new DataView(new ArrayBuffer(44 + s.length * 2)), str = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    str(0, "RIFF"); b.setUint32(4, 36 + s.length * 2, true); str(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, "data"); b.setUint32(40, s.length * 2, true);
    for (let i = 0; i < s.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s[i])) * 32767, true);
    return b.buffer;
  };
  let audio = null;
  // Ringing again stops the bell and starts it from the beginning.
  const ring = () => {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      audio ??= new Audio(URL.createObjectURL(new Blob([wav()], { type: "audio/wav" })));
      audio.pause(); audio.currentTime = 0; audio.play()?.catch(() => {});
    } catch { /* a silent bell still works */ }
  };
  return { samples, wav, ring, RATE, LENGTH, STRIKES, PARTS, BASE };
})();
// A top-level const is not a property of globalThis, so the bundled 3D ride could not see it. Publish it there.
globalThis.AMS_BELL = AMS_BELL;
