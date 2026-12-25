// Der eingebettete YouTube-Player als Musikquelle: spielt den Song direkt von YouTube und liefert die Spieluhr.
// Nichts wird heruntergeladen, darum braucht es Internet, aber keinen PC
import { audio } from './audio.js';
import { $ } from './ui.js';
const NET = 'Für YouTube-Level brauchst du Internet.';
const WHY = { 2: 'Dieser Link führt zu keinem Video.', 5: 'YouTube kann das Video hier nicht abspielen.', 100: 'Dieses Video gibt es nicht mehr oder es ist privat.', 101: 'Dieses Video gibt es nicht oder es darf nur direkt bei YouTube laufen. Nimm eine andere Version vom selben Lied.' }; WHY[150] = WHY[101];
// Am iPhone darf ein Video nur mit Ton starten, wenn es angetippt wurde. Stumm geschaltet wird dort erst, wenn es läuft
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let api = null;
function loadApi() {
  return (api ||= new Promise((ok, no) => {
    if (window.YT && window.YT.Player) return ok();
    const s = document.createElement('script'), bad = () => { api = null; s.remove(); no(new Error(NET)); }, t = setTimeout(bad, 15000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(); }; s.onerror = () => { clearTimeout(t); bad(); }; s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
  }));
}
class Tube {
  constructor() { this.p = null; this.id = ''; this.from = 0; this.speed = 1; this.want = false; this.mark = 0; this.onfail = null; this.open_ = true; this.free = false; this.pend = null; }
  warm() { loadApi().catch(() => {}); }
  // Lädt ein Video in den Player, ohne es zu starten
  async open(id) {
    await loadApi(); $('tube').classList.add('da'); this.stop(); this.hint(false); if (this.p && this.id === id) return;
    const wait = new Promise((ok, no) => { const t = setTimeout(() => { this.pend = null; this.id = ''; no(new Error('YouTube antwortet gerade nicht. Probier es noch einmal.')); }, 15000); this.pend = { ok: () => { clearTimeout(t); this.pend = null; ok(); }, no: e => { clearTimeout(t); this.pend = null; this.id = ''; no(e); } }; });
    this.id = id;
    if (this.p) this.p.cueVideoById(id);
    else {
      $('tubeBox').replaceChildren(document.createElement('div'));
      const p = new window.YT.Player($('tubeBox').firstChild, { host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', videoId: id, playerVars: { playsinline: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, origin: location.origin },
        events: { onReady: () => { this.p = p; this.pend && this.pend.ok(); }, onStateChange: e => { if (e.data === 5 && this.pend) this.pend.ok(); }, onError: e => { const m = new Error(WHY[e.data] || 'YouTube kann das Video hier nicht abspielen.'); if (this.pend) this.pend.no(m); else { this.stop(); this.id = ''; this.onfail && this.onfail(m.message); } } } });
    }
    await wait;
  }
  get title() { try { return this.p.getVideoData().title || ''; } catch { return ''; } }
  get length() { try { return this.p.getDuration() || 0; } catch { return 0; } }
  // Gleiche Schnittstelle wie audio: play, position, stop, gate
  play(_, pos) {
    this.mark = Math.max(0, pos); this.want = true; this.ok = false; this.unAt = 0; this.since = performance.now() / 1000; this.hint(false);
    const rates = this.p.getAvailablePlaybackRates() || [1], r = rates.reduce((a, b) => (Math.abs(b - this.speed) < Math.abs(a - this.speed) ? b : a), 1);
    this.open_ = true; this.p.unMute(); this.p.setVolume(Math.round(audio.vol.music * 100)); this.p.setPlaybackRate(r); this.p.seekTo(this.from + this.mark * this.speed, true); this.p.playVideo();
  }
  // Die Uhr steht, solange das Video lädt, Werbung läuft oder das iPhone noch auf einen Tipp wartet
  position() {
    if (!this.want || !this.p) return this.mark - audio.offset;
    const now = performance.now() / 1000, raw = this.p.getCurrentTime() || 0, t = (raw - this.from) / this.speed, run = this.p.getPlayerState() === 1;
    // Hält das iPhone das Video beim Einschalten des Tons an, läuft der Song ab jetzt durch
    if (this.unAt && now - this.unAt < 1.2 && this.p.getPlayerState() === 2) { this.unAt = 0; this.free = true; this.p.playVideo(); }
    if (!run || (!this.ok && Math.abs(t - this.mark) > 2.5)) { this.ok = false; if (now - this.since > 1.6) this.hint(true); return this.mark - audio.offset; }
    if (!this.ok) { this.ok = true; this.est = t; this.hint(false); if (!this.open_ && !this.free) this.p.mute(); }
    else { this.est += ((now - this.then) * (this.p.getPlaybackRate() || 1)) / this.speed; const d = t - this.est; this.est += Math.abs(d) > 0.12 ? d : d * 0.05; }
    this.then = this.since = now; this.mark = this.mark - this.est > 0.25 ? this.est : Math.max(this.mark, this.est); return this.mark - audio.offset;
  }
  get running() { return this.want && this.ok; }
  stop() { this.want = false; this.ok = false; try { this.p && this.p.pauseVideo(); } catch { /* noch nicht bereit */ } }
  gate(on) { this.open_ = on; if (this.free || !this.p || (ios && !this.ok)) return; if (on) { this.unAt = performance.now() / 1000; this.p.unMute(); } else { this.unAt = 0; this.p.mute(); } }
  hint(on) { if (this.hinted === on) return; this.hinted = on; $('tubeHint').hidden = !on; $('tube').classList.toggle('frei', on); }
  hide() { if (!$('tube').classList.contains('da')) return; this.stop(); this.hint(false); $('tube').classList.remove('da'); }
}
export const tube = new Tube();
