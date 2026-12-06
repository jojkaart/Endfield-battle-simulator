// Accuracy round 31, 2026-12-02 (docs/open-problems.md "Liino's own damage error"; the kit's finale note): each logged
// finale of Liino's (ultimate_skill_soundwave_02_projhit, launched at the ultimate's frame 508; her stance's aura,
// ultskill_music_tag, is the ultimate's CreateBuffAction 77–527 autoFinishByAction) against the replay's Cosmovoice
// Amp and song windows, the log's last listing of her Amp (buff_common_affixes_enhance_pulse from her) on anyone
// within 2 s before to 3 s after it, and the first later hit that doesn't list it: how far past the finale's landing
// the stance runs.
//
//   node scripts/probes/liino/finale-cosmovoice.ts            (every development log with Liino; a replay each)
//
// Development logs only (devFixtures: verified, pending, multi-target; never fixtures/holdout/).

import { loadGameData } from "@efsim/data";
import { devFixtures, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

if (process.argv.includes("--help")) {
  process.stdout.write("node scripts/probes/liino/finale-cosmovoice.ts: each logged finale of Liino's against the replay's Cosmovoice and the log's last listing of its Amp (see the header)\n");
  process.exit(0);
}

const data = loadGameData();
const L = "chr_0035_liino";
const s = (ms: number) => (ms / 1000).toFixed(3);
const lists = (h: { readonly effects?: readonly { readonly buff: string; readonly source?: string | null }[] }) => h.effects?.some((e) => /enhance_pulse/.test(e.buff) && e.source === L) ?? false;
for (const { short, fx } of devFixtures({ withAllOperators: [L] })) {
  const finales = fx.hits.filter((h) => h.operator === L && h.event === `${L}_ultimate_skill_soundwave_02_projhit`);
  if (!finales.length) continue;
  const { replay } = logBuffReplay(data, fx);
  const amp = replay.kitWindows(`${L}:cosmovoice_amp`, L);
  const song = replay.kitWindows(`${L}:cosmovoice_song`, L);
  for (const f of finales) {
    const a = amp.filter((w) => w.start <= f.t && w.end >= f.t - 3000).at(-1);
    const sg = song.filter((w) => w.start <= f.t && w.end >= f.t - 3000).at(-1);
    const listed = fx.hits.filter((h) => lists(h) && h.t >= f.t - 2000 && h.t <= f.t + 3000).map((h) => h.t);
    const unlisted = fx.hits.find((h) => h.t > f.t && !lists(h))?.t;
    const window = (w: { readonly start: number; readonly end: number } | undefined) => (w ? `${s(w.start)}–${s(w.end)}` : "none");
    process.stdout.write(`${short} finale ${s(f.t)} listed ${lists(f) ? "yes" : "no"}  replay amp ${window(a)}  song ${window(sg)}  log's Amp last listed ${listed.length ? s(Math.max(...listed)) : "-"}, first hit after without it ${unlisted !== undefined ? s(unlisted) : "-"}\n`);
  }
}
