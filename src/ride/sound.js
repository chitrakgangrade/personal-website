// The sound of the ride: a street that changes with where you are, and Dutch voices. Off until somebody taps the sound button.
// Nothing is downloaded. Every sound is made here from noise and a few bell tones (the way public/site/ams-bell.js makes the bell),
// so there is no recording, no licence and no file for a phone to wait for.
const RATE = 22050, TAU = Math.PI * 2;

// ---------- making the sounds (plain numbers, no browser needed) ----------
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; }; // -1 up to 1, the same every time
const make = (seconds, fn) => { const n = Math.round(RATE * seconds), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = fn(i / RATE, i); return out; };
const peak = (a, to = 0.8) => { let p = 0; for (const v of a) p = Math.max(p, Math.abs(v)); const k = p ? to / p : 0; for (let i = 0; i < a.length; i++) a[i] *= k; return a; };
// A loop must not click where it starts again: the end fades into the beginning.
const loop = (a, fade = Math.round(RATE * 0.4)) => { const n = a.length - fade, out = a.slice(0, n); for (let i = 0; i < fade; i++) { const k = i / fade; out[i] = a[i] * k + a[n + i] * (1 - k); } return out; };
const lowpass = (a, k) => { let y = 0; return a.map((x) => (y += k * (x - y))); };

const SOUNDS = {
  // The low rumble of a city: far-off engines, wind between houses.
  hum: () => { const r = dice(3), n = make(6.4, () => r()); return loop(peak(lowpass(lowpass(n, 0.03), 0.2).map((v) => v * 6), 0.5)); },
  // Water slapping the canal wall: soft noise that swells and fades.
  water: () => { const r = dice(5), n = lowpass(make(6.4, () => r()), 0.1); return loop(peak(n.map((v, i) => v * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(TAU * 0.31 * i / RATE + Math.sin(i / RATE * 1.3)))) ), 0.5)); },
  // Rain on stones: bright noise.
  rain: () => { const r = dice(7), n = make(6.4, () => r()), soft = lowpass(n, 0.35); return loop(peak(n.map((v, i) => v - soft[i]), 0.35)); },
  // Café chatter: noise in the range of the voice, switched on and off like syllables, in bursts like sentences.
  chatter: () => {
    const r = dice(11), n = make(6.4, () => r()), a = lowpass(n, 0.25), b = lowpass(n, 0.04), voice = a.map((v, i) => v - b[i]);
    const syl = []; for (let t = 0; t < 6.4; t += 0.11 + Math.abs(r()) * 0.1) syl.push([t, Math.abs(r()), 0.04 + Math.abs(r()) * 0.07]);
    return loop(peak(voice.map((v, i) => { const t = i / RATE; let e = 0; for (const [at, h, len] of syl) { const d = t - at; if (d > 0 && d < len * 3) e = Math.max(e, h * Math.exp(-d / len)); } return v * e * (0.5 + 0.5 * Math.sin(TAU * 0.4 * t + 1)); }), 0.4));
  },
};
// One-off sounds, played now and then.
const ONCE = {
  // A gull: a few cries that slide down.
  gull: () => peak(make(1.6, (t) => { let v = 0; for (const [at, f] of [[0, 1900], [0.42, 1750], [0.8, 1650]]) { const d = t - at; if (d > 0 && d < 0.34) v += Math.sin(TAU * (f * d - 900 * d * d)) * Math.sin(Math.PI * d / 0.34) ** 0.7; } return v; }), 0.6),
  // A bike bell somewhere down the street: the same bell as the one on the handlebars.
  bell: () => peak(Float32Array.from(globalThis.AMS_BELL?.samples(RATE) ?? []), 0.5),
  // A church bell: uneven partials of a low note, ringing a long time. The tune is a few strokes.
  church: () => { const PARTS = [[0.5, 0.6, 1.1], [1, 1, 1.5], [1.2, 0.55, 2], [1.5, 0.4, 2.4], [2, 0.5, 3], [2.5, 0.25, 4], [4.1, 0.15, 6]]; return peak(make(5.5, (t) => { let v = 0; for (const [at, base] of [[0, 392], [1.4, 330], [2.8, 392]]) { const d = t - at; if (d < 0) continue; for (const [m, a, k] of PARTS) v += a * Math.exp(-d * k * 0.9) * Math.sin(TAU * base * m * d); } return v * Math.min(1, t / 0.004); }), 0.7); },
  // A tram: its bell, two quick dings.
  tram: () => peak(make(0.9, (t) => { let v = 0; for (const at of [0, 0.19]) { const d = t - at; if (d > 0) v += Math.exp(-d * 9) * (Math.sin(TAU * 1850 * d) + 0.4 * Math.sin(TAU * 4500 * d)) * Math.min(1, d / 0.002); } return v; }), 0.6),
};
export const BEDS = Object.keys(SOUNDS), EVENTS = Object.keys(ONCE), sounds = { ...SOUNDS, ...ONCE };

// How loud each part of the street is, from where the bike is: metres to the canal, metres to a tram line, how many café tables are near, the weather.
export const mixFor = ({ water = 99, rail = 99, seats = 0, sky = "sun" } = {}) => {
  const k = (v, near, far) => Math.max(0, Math.min(1, (far - v) / (far - near))), wet = sky === "rain";
  return { hum: 0.55, water: k(water, 4, 26) * 0.8, rain: wet ? 0.6 : 0, chatter: (seats > 0 ? 0.55 : 0.16) * (wet ? 0.5 : 1) };
};
// How likely each one-off sound is, per second.
export const oddsFor = ({ water = 99, rail = 99, sky = "sun" } = {}) => {
  const out = sky === "sun" || sky === "spring" || sky === "evening", sea = water < 40;
  return { gull: out ? (sea ? 0.1 : 0.03) : 0, bell: 0.06, church: 0.012, tram: rail < 45 ? 0.1 : 0 };
};

// ---------- playing them ----------
let ctx = null, master = null, beds = {}, buffers = {}, tick = 0, on = false, keep = null, scene = {}, listeners = [];
const silence = () => { const b = new DataView(new ArrayBuffer(44 + 2 * 2205)), s = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); s(0, "RIFF"); b.setUint32(4, 36 + 4410, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 22050, true); b.setUint32(28, 44100, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, 4410, true); return new Blob([b.buffer], { type: "audio/wav" }); };
const buffer = (name) => buffers[name] ??= (() => { const a = sounds[name](); if (!a.length) return null; const q = ctx.createBuffer(1, a.length, RATE); q.copyToChannel(a, 0); return q; })();
const play = (name, gain = 0.6, pan = 0) => { if (!ctx || !on || !buffer(name)) return; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buffer(name); g.gain.value = gain; src.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(master); } else g.connect(master); src.start(); };

const stop = () => {
  on = false; clearInterval(tick); tick = 0; try { speechSynthesis?.cancel(); } catch { /* no voice, no problem */ } try { keep?.pause(); } catch { /* fine */ }
  const c = ctx; ctx = null; master = null; beds = {}; buffers = {}; try { c?.close(); } catch { /* fine */ } for (const f of listeners) f(false);
};
const start = () => {
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!Ctx) return false;
  // On an iPhone, sound made by a page is muted by the silent switch unless the page says it is playing media. A silent clip says so too.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; keep ??= Object.assign(new Audio(URL.createObjectURL(silence())), { loop: true }); keep.play()?.catch(() => {}); } catch { /* the sound still works, only the silent switch may mute it */ }
  try { ctx = new Ctx({ sampleRate: RATE }); } catch { try { ctx = new Ctx(); } catch { return false; } }
  ctx.resume?.(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); on = true;
  for (const name of BEDS) { const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buffer(name); src.loop = true; g.gain.value = 0; src.connect(g); g.connect(master); src.start(); beds[name] = g; }
  tune(scene);
  tick = setInterval(() => { const o = oddsFor(scene); for (const k of EVENTS) if (Math.random() < o[k]) play(k, k === "church" ? 0.22 : 0.3, Math.random() * 1.4 - 0.7); }, 1000);
  for (const f of listeners) f(true); return true;
};
// Called a few times a second with where the bike is.
const tune = (s) => { scene = s; if (!ctx || !on) return; const m = mixFor(s); for (const k in beds) beds[k].gain.setTargetAtTime(m[k] ?? 0, ctx.currentTime, 0.8); };

// ---------- voices ----------
// The browser's own Dutch voice, if the phone has one. It may sound robotic. Without one, the caption is all there is.
const dutch = () => { try { return speechSynthesis.getVoices().find((v) => /^nl(-|_|$)/i.test(v.lang)) ?? null; } catch { return null; } };
const speak = (text, who = 0) => { if (!on) return false; try { const v = dutch(); if (!v) return false; const u = new SpeechSynthesisUtterance(text); u.lang = "nl-NL"; u.voice = v; u.rate = 0.92 + (who % 3) * 0.05; u.pitch = 0.8 + (who % 5) * 0.12; u.volume = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); return true; } catch { return false; } };

export const sound = { on: () => on, start, stop, tune, speak, toggle: () => (on ? (stop(), false) : start()), watch: (f) => listeners.push(f) };
