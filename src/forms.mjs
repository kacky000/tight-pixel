// The lossless forms an image can take: a palette (at most 256 colours, transparent entries first so tRNS is short),
// grey, grey with alpha, RGB, or RGBA. Each form is { ct, bpp, samples, plte, trns, label }.

export function analyse(rgba) {
  const n = rgba.length >>> 2;
  const words = new Uint32Array(rgba.buffer, rgba.byteOffset, n);
  let opaque = true;
  let grey = true;
  const counts = new Map();
  let many = false;
  for (let i = 0, d = 0; i < n; i++, d += 4) {
    if (rgba[d + 3] !== 255) opaque = false;
    if (rgba[d] !== rgba[d + 1] || rgba[d] !== rgba[d + 2]) grey = false;
    if (!many) {
      const w = words[i];
      const k = counts.get(w);
      if (k === undefined) { if (counts.size === 256) many = true; else counts.set(w, 1); }
      else counts.set(w, k + 1);
    }
  }
  return { opaque, grey, counts: many ? null : counts, words };
}

function colourOf(word) {
  const b = new Uint8Array(Uint32Array.of(word).buffer);
  return [b[0], b[1], b[2], b[3]];
}

/** The palette form with entries in a given order ('luminance' or 'count'). */
export function paletteForm(info, order) {
  const entries = [...info.counts.entries()].map(([word, count]) => ({ word, count, c: colourOf(word) }));
  const lum = (e) => 299 * e.c[0] + 587 * e.c[1] + 114 * e.c[2];
  entries.sort((x, y) => {
    const tx = x.c[3] === 255 ? 1 : 0;
    const ty = y.c[3] === 255 ? 1 : 0;
    if (tx !== ty) return tx - ty;
    if (order === 'luminance') return lum(x) - lum(y) || x.word - y.word;
    return y.count - x.count || x.word - y.word;
  });
  const index = new Map(entries.map((e, i) => [e.word, i]));
  const plte = new Uint8Array(entries.length * 3);
  let lastTransparent = 0;
  entries.forEach((e, i) => {
    plte.set(e.c.slice(0, 3), i * 3);
    if (e.c[3] !== 255) lastTransparent = i + 1;
  });
  const trns = lastTransparent ? Uint8Array.from(entries.slice(0, lastTransparent), (e) => e.c[3]) : null;
  const n = info.words.length;
  const samples = new Uint8Array(n);
  for (let i = 0; i < n; i++) samples[i] = index.get(info.words[i]);
  return { ct: 3, bpp: 1, samples, plte, trns, label: `palette-${order}` };
}

/** The direct form: grey, grey+alpha, RGB or RGBA, whichever the image allows with the fewest channels. */
export function directForm(rgba, info) {
  const ct = info.grey ? (info.opaque ? 0 : 4) : (info.opaque ? 2 : 6);
  const ch = { 0: 1, 4: 2, 2: 3, 6: 4 }[ct];
  if (ct === 6) return { ct, bpp: 4, samples: rgba, plte: null, trns: null, label: 'rgba' };
  const n = rgba.length >>> 2;
  const out = new Uint8Array(n * ch);
  for (let i = 0, d = 0, s = 0; i < n; i++, d += 4, s += ch) {
    if (ct === 0) out[s] = rgba[d];
    else if (ct === 4) { out[s] = rgba[d]; out[s + 1] = rgba[d + 3]; }
    else { out[s] = rgba[d]; out[s + 1] = rgba[d + 1]; out[s + 2] = rgba[d + 2]; }
  }
  return { ct, bpp: ch, samples: out, plte: null, trns: null, label: { 0: 'grey', 4: 'grey-alpha', 2: 'rgb' }[ct] };
}

/**
 * The keyed form: when every pixel is opaque except one exact value at alpha 0 that no opaque pixel shares, grey or
 * RGB with a tRNS key stands in for the alpha channel. Null when the image has no such value.
 */
export function keyedForm(rgba, info) {
  let key = -1;
  for (let d = 0; d < rgba.length; d += 4) {
    const a = rgba[d + 3];
    if (a === 255) continue;
    if (a !== 0) return null;
    const v = (rgba[d] << 16) | (rgba[d + 1] << 8) | rgba[d + 2];
    if (key === -1) key = v;
    else if (key !== v) return null;
  }
  if (key === -1) return null;
  for (let d = 0; d < rgba.length; d += 4) {
    if (rgba[d + 3] === 255 && ((rgba[d] << 16) | (rgba[d + 1] << 8) | rgba[d + 2]) === key) return null;
  }
  const opaqueInfo = { ...info, opaque: true };
  const form = directForm(rgba, opaqueInfo);
  form.trns = info.grey ? Uint8Array.of(0, key & 255) : Uint8Array.of(0, key >> 16, 0, (key >> 8) & 255, 0, key & 255);
  form.label += '-keyed';
  return form;
}

/** Every form worth trying for this image. */
export function formsOf(rgba) {
  const info = analyse(rgba);
  const forms = [];
  if (info.counts) forms.push(paletteForm(info, 'luminance'), paletteForm(info, 'count'));
  // A palette of a colour image is a third of RGB's bytes or less; only grey images try their direct form beside it.
  if (!info.counts || info.grey) {
    forms.push(directForm(rgba, info));
    if (!info.opaque) { const k = keyedForm(rgba, info); if (k) forms.push(k); }
  }
  return forms;
}
