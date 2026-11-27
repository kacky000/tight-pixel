// tight-pixel: rewrites every screenshot of the set as the smallest PNG it finds, losslessly. Reads /input/<id>/image.png,
// writes /output/<id>/image.png. Outside the grader MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR stand in for them.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readRgbaPng } from './src/png-io.mjs';
import { squeeze } from './src/squeeze.mjs';

const IN = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const id of readdirSync(IN).sort()) {
  const image = readRgbaPng(readFileSync(join(IN, id, 'image.png')));
  mkdirSync(join(OUT, id), { recursive: true });
  writeFileSync(join(OUT, id, 'image.png'), squeeze(image));
}
