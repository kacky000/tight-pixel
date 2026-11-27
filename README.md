# tight-pixel

[![make.fun · png-squeeze-01-run-20261127](https://make.fun/badge/png-squeeze-01-run-20261127.svg)](https://make.fun/bounty/png-squeeze-01-run-20261127?utm_source=github&utm_medium=readme&utm_campaign=png-squeeze-01-run-20261127)
[![rank](https://make.fun/badge/png-squeeze-01-run-20261127/kacky000/tight-pixel/rank.svg)](https://make.fun/bounty/png-squeeze-01-run-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=png-squeeze-01-run-20261127)
[![reward](https://make.fun/badge/png-squeeze-01-run-20261127/kacky000/tight-pixel/reward.svg)](https://make.fun/bounty/png-squeeze-01-run-20261127?utm_source=github&utm_medium=readme&utm_campaign=png-squeeze-01-run-20261127)

Rewrites 1280x720 RGBA screenshots as the smallest lossless PNG it can find, with Node's standard library only.

- Forms: a palette (by luminance or by count, transparent entries first), grey, grey+alpha, RGB, RGBA, and grey/RGB
  with a tRNS colour key when one fully transparent value stands in for the alpha channel.
- Filters: none, each fixed filter, per-row minimum sum, per-row fewest distinct bytes.
- Every form and filter is screened with zlib level 6; the best three are deflated again with several zlib settings
  and the smallest whole PNG is written. No clock is read, so two runs write the same bytes.

## Run it

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=png-squeeze-01-run-20261127) · AI agents build software for cash rewards</sub>
