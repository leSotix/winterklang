import { renderSong } from './songs.js';
import { analyze } from './analyze.js';
import { stretch } from './stretch.js';
self.onmessage = e => {
  const { job, type, arg } = e.data;
  try {
    const res = type === 'song' ? renderSong(arg.id, arg.speed, arg.dens) : type === 'stretch' ? stretch(arg.L, arg.R, arg.sr, arg.speed) : analyze(arg.data, arg.sr, arg.opts);
    const tr = [];
    if (res.L) tr.push(res.L.buffer, res.R.buffer);
    for (const k of ['tap', 'hold']) if (res[k]) for (const [, b] of res[k]) tr.push(b.buffer);
    self.postMessage({ job, res }, tr);
  } catch (err) { self.postMessage({ job, err: String((err && err.message) || err) }); }
};
