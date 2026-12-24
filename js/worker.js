import { renderSong } from './songs.js';
import { analyze } from './analyze.js';
self.onmessage = e => {
  const { job, type, arg } = e.data;
  try {
    const res = type === 'song' ? renderSong(arg) : analyze(arg.data, arg.sr, arg.opts);
    const tr = [];
    if (res.L) tr.push(res.L.buffer, res.R.buffer);
    for (const k of ['tap', 'hold']) if (res[k]) for (const [, b] of res[k]) tr.push(b.buffer);
    self.postMessage({ job, res }, tr);
  } catch (err) { self.postMessage({ job, err: String((err && err.message) || err) }); }
};
