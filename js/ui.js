// Kleine Helfer für alles, was kein Canvas ist
import { audio } from './audio.js';
export const $ = id => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== '') e.textContent = text; return e; };
export const btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; if (f) b.addEventListener('click', e => { audio.unlock(); audio.click(); f(e); }); return b; };
export const tap = (id, f) => $(id).addEventListener('click', e => { audio.unlock(); audio.click(); f(e); });
let toastT;
export function toast(msg, gold = false, ms = 4200) { const t = $('toast'); t.textContent = msg; t.classList.toggle('gold', gold); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
export function busy(msg) { $('busy').hidden = !msg; if (msg) $('busyText').textContent = msg; }
export const nr = n => Math.round(n).toLocaleString('de-AT');
export const starSvg = on => `<svg viewBox="-12 -12 24 24" class="${on ? 'got' : ''}" aria-hidden="true"><path d="M0-10 2.9-3.9 9.6-3 4.7 1.7 5.9 8.3 0 5.1-5.9 8.3-4.7 1.7-9.6-3-2.9-3.9Z" fill="${on ? '#ffc94d' : 'rgba(10,22,70,.65)'}" stroke="${on ? '#fff3c4' : 'rgba(190,215,255,.6)'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
// Zwei Tipps für alles, was sich nicht zurückholen lässt
export function twice(b, ask, f) { let at = 0; const text = b.textContent; b.addEventListener('click', () => { audio.unlock(); audio.click(); if (Date.now() - at < 4000) { at = 0; b.textContent = text; f(); } else { at = Date.now(); b.textContent = ask; setTimeout(() => (b.textContent = text), 4000); } }); return b; }
// Kleines Bild auf eigener Leinwand
export function pic(w, h, draw, cls) { const c = el('canvas', cls), d = Math.min(3, devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; const x = c.getContext('2d'); x.scale(d, d); draw(x, w, h); return c; }
