// Plays the street. Off until somebody taps the sound button; nothing is downloaded before that, and then only what is needed.
import { BEDS, MOMENTS, VOICES } from "./street.js";
let ctx = null, master = null, room = null, keep = null, on = false, tick = 0, folder = "", files = {}, bed = null, wet = null, talking = null, timers = [], listeners = [], caption = () => {};
const BLEND = 1.6, later = (secs, fn) => timers.push(setTimeout(fn, secs * 1000));
const silence = () => { const b = new DataView(new ArrayBuffer(44 + 2 * 2205)), s = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); s(0, "RIFF"); b.setUint32(4, 36 + 4410, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 22050, true); b.setUint32(28, 44100, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, 4410, true); return new Blob([b.buffer], { type: "audio/wav" }); };
const file = (name) => files[name] ??= fetch(`${folder}${name}.m4a`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name)))).then((a) => new Promise((yes, no) => ctx.decodeAudioData(a, yes, no))).catch(() => { delete files[name]; return null; });
// One pass of a sound, soft at both ends.
const once = (buf, to, at, edge) => { const s = ctx.createBufferSource(), g = ctx.createGain(), end = at + buf.duration; s.buffer = buf; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + edge); g.gain.setValueAtTime(1, Math.max(at + edge, end - edge)); g.gain.linearRampToValueAtTime(0, end); s.connect(g); g.connect(to); s.start(at); return s; };
// A bed goes round and round: each pass fades into the next, so you never hear where it starts again.
const lay = (name, loud) => { const b = { name, gain: ctx.createGain(), next: 0, buf: null }; b.gain.gain.value = 0; b.gain.connect(room); file(name).then((buf) => { if (!buf || !ctx || b.gone) return; b.buf = buf; b.next = ctx.currentTime + 0.05; round(b); b.gain.gain.setTargetAtTime(loud, ctx.currentTime, 0.7); }); return b; };
const round = (b) => { if (b?.buf && !b.gone && ctx.currentTime > b.next - 2) { once(b.buf, b.gain, Math.max(b.next, ctx.currentTime), BLEND); b.next += b.buf.duration - BLEND; } };
const lift = (b) => { if (!b) return; b.gone = true; b.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.6); setTimeout(() => b.gain.disconnect(), 4000); };

const start = () => {
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!Ctx) return false;
  // On an iPhone, sound made by a page is muted by the silent switch unless the page says it is playing media. A silent clip says so too.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; keep ??= Object.assign(new Audio(URL.createObjectURL(silence())), { loop: true }); keep.play()?.catch(() => {}); } catch { /* the sound still works, only the silent switch may mute it */ }
  try { ctx = new Ctx(); } catch { return false; }
  ctx.resume?.(); master = ctx.createGain(); master.connect(ctx.destination); room = ctx.createGain(); room.connect(master); on = true; tick = setInterval(() => { round(bed); round(wet); }, 500);
  for (const f of listeners) f(true); return true;
};
const stop = () => { on = false; clearInterval(tick); for (const t of timers) clearTimeout(t); timers = []; try { keep?.pause(); } catch { /* fine */ } const c = ctx; ctx = master = room = bed = wet = talking = null; files = {}; try { c?.close(); } catch { /* fine */ } for (const f of listeners) f(false); };
// What runs underneath. Rain comes on top of it.
const under = (name, rain) => { if (!on) return; if (BEDS[name] && bed?.name !== name) { lift(bed); bed = lay(name, rain ? 0.6 : 1); } if (rain && !wet) wet = lay("rain", 0.8); else if (!rain && wet) { lift(wet); wet = null; } };
// A moment or a voice. One at a time; while somebody talks, the street steps back. Says whether it could start.
const play = (name) => {
  const clip = VOICES[name] ?? MOMENTS[name]; if (!on || talking || !clip) return false; const mine = talking = { name };
  file(name).then((buf) => {
    if (!on || talking !== mine) return; if (!buf) { talking = null; return; }
    once(buf, master, ctx.currentTime + 0.05, 0.12); if (clip.says) room.gain.setTargetAtTime(0.3, ctx.currentTime, 0.3);
    if (clip.note) caption(...clip.note, Math.min(6, clip.secs)); clip.says?.forEach(([at, nl, en], i) => later(at, () => caption(nl, en, Math.min(4.5, (clip.says[i + 1]?.[0] ?? clip.secs) - at), clip.who)));
    later(clip.secs, () => { talking = null; room?.gain.setTargetAtTime(1, ctx.currentTime, 0.8); });
  });
  return true;
};
// A short sound right now, over everything else: a shout, a camera.
const shout = (name, loud = 1, pan = 0) => { if (!on) return; file(name).then((buf) => { if (!on || !buf) return; const g = ctx.createGain(); g.gain.value = loud; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(master); } else g.connect(master); once(buf, g, ctx.currentTime + 0.02, 0.01); }); };
const ready = (names) => { if (on) names.forEach(file); };
export const sound = { shout, ready, on: () => on, busy: () => !!talking, start, stop, under, play, toggle: () => (on ? (stop(), false) : start()), watch: (f) => listeners.push(f), from: (path) => { folder = path; }, captions: (f) => { caption = f; } };
