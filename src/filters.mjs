// PNG row filters and the ways to choose them: one filter for every row, or per row by the minimum sum of absolute
// signed bytes, or per row by the fewest distinct bytes. Each returns the filtered stream (a filter byte per row).

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** Row `cur` filtered with `type` against the row above (`prev`, zeros for the first) into `out`. */
export function filterRow(type, cur, prev, bpp, out) {
  const n = cur.length;
  for (let i = 0; i < n; i++) {
    const a = i >= bpp ? cur[i - bpp] : 0;
    const b = prev[i];
    const c = i >= bpp ? prev[i - bpp] : 0;
    const x = cur[i];
    out[i] = type === 0 ? x : type === 1 ? x - a : type === 2 ? x - b : type === 3 ? x - ((a + b) >> 1) : x - paeth(a, b, c);
  }
}

function sumAbs(row) {
  let s = 0;
  for (let i = 0; i < row.length; i++) { const v = row[i]; s += v < 128 ? v : 256 - v; }
  return s;
}

const seen = new Uint8Array(256);
function distinct(row) {
  seen.fill(0);
  let k = 0;
  for (let i = 0; i < row.length; i++) if (!seen[row[i]]) { seen[row[i]] = 1; k++; }
  return k;
}

/** The filtered stream of a form under a strategy: 0..4 (fixed), 'minsum' or 'distinct'. */
export function filterImage(form, width, height, strategy) {
  const stride = width * form.bpp;
  const out = new Uint8Array((stride + 1) * height);
  const zero = new Uint8Array(stride);
  const trial = Array.from({ length: 5 }, () => new Uint8Array(stride));
  for (let y = 0; y < height; y++) {
    const cur = form.samples.subarray(y * stride, (y + 1) * stride);
    const prev = y ? form.samples.subarray((y - 1) * stride, y * stride) : zero;
    let type = typeof strategy === 'number' ? strategy : 0;
    if (typeof strategy === 'number') filterRow(type, cur, prev, form.bpp, trial[type]);
    else {
      let best = Infinity;
      for (let t = 0; t < 5; t++) {
        filterRow(t, cur, prev, form.bpp, trial[t]);
        const cost = strategy === 'minsum' ? sumAbs(trial[t]) : distinct(trial[t]);
        if (cost < best) { best = cost; type = t; }
      }
    }
    out[y * (stride + 1)] = type;
    out.set(trial[type], y * (stride + 1) + 1);
  }
  return out;
}
