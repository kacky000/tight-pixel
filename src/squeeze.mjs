// The search for the smallest file: every form under every filter strategy is screened with zlib at level 6, then
// the best few are deflated again at level 9 with each zlib strategy, and the smallest whole PNG is kept. The work
// is fixed by the image (no clock is read), so two runs write the same bytes.

import { deflateSync, constants } from 'node:zlib';
import { formsOf } from './forms.mjs';
import { filterImage } from './filters.mjs';
import { writePng } from './png-io.mjs';

const STRATEGIES = [0, 1, 2, 3, 4, 'minsum', 'distinct'];
const FINAL = [
  { level: 6 },
  { level: 9, memLevel: 8 },
  { level: 9, memLevel: 9, strategy: constants.Z_DEFAULT_STRATEGY },
  { level: 9, memLevel: 9, strategy: constants.Z_FILTERED },
];
const KEEP = 3;

export function squeeze({ width, height, rgba }) {
  const trials = [];
  for (const form of formsOf(rgba)) {
    // A palette rarely gains from filtering; it tries none, the minimum sum and the fewest distinct bytes.
    const strategies = form.ct === 3 ? [0, 'minsum', 'distinct'] : STRATEGIES;
    for (const s of strategies) {
      const filtered = filterImage(form, width, height, s);
      const size = deflateSync(filtered, { level: 6 }).length + (form.plte?.length ?? 0) + (form.trns?.length ?? 0);
      trials.push({ form, s, filtered, size });
    }
  }
  trials.sort((a, b) => a.size - b.size);
  let best = null;
  for (const t of trials.slice(0, KEEP)) {
    for (const opts of FINAL) {
      const png = writePng(width, height, t.form.ct, t.form.plte, t.form.trns, deflateSync(t.filtered, opts));
      if (!best || png.length < best.length) best = png;
    }
  }
  return best;
}
