// Which hits land twice while Si's Inksoul stands beside its host (round 128)? Her text: DMG dealt to the Inksoul is dealt to
// its host, and "when dealing DMG or applying effects to both the Inksoul and the host, only 1 instance of the DMG or
// effect is dealt". Per logged event, the hits of one operator within 60 ms counted together, inside the log check's
// replay's Inksoul windows (kit buff inksoul) against outside them, over the development logs with Si and one target:
// an event whose groups are twice as large only inside lands on both. A row per event with at least --min groups inside
// (default 3), those whose mean group grows by half first.
// Run: node scripts/with-lock.ts --name inksoul-doubles --kind single node scripts/probes/targets/inksoul-doubles.ts [--min n] [--fights <event regex>]
import { fileURLToPath } from "node:url";
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay } from "@efsim/logs";
import { printHelp } from "../../usage.ts";

const TOGETHER_MS = 60;

function main(argv: readonly string[]): void {
  const valueOf = (flag: string) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const min = Number(valueOf("--min") ?? "3");
  const list = valueOf("--fights");
  const raw = loadGameData();
  const si = operatorId(raw, "Si");
  const groups = new Map<string, { inside: number[]; outside: number[]; fights: string[] }>();
  for (const { fx, short } of devFixtures({ withAllOperators: [si] })) {
    if (fx.severalTargets) continue;
    process.stderr.write(`inksoul-doubles ${short}\n`);
    const { replay } = logBuffReplay(fixtureData(raw, fx), fx);
    const windows = replay.kitWindows(`${si}:inksoul`, si);
    const last = new Map<string, { t: number; n: number }>();
    const done = (event: string, g: { readonly t: number; readonly n: number }) => {
      const x = groups.get(event) ?? { inside: [], outside: [], fights: [] };
      groups.set(event, x);
      const on = windows.some((w) => g.t >= w.start && g.t < w.end);
      x[on ? "inside" : "outside"].push(g.n);
      if (on) x.fights.push(`${short}@${(g.t / 1000).toFixed(1)}:${g.n}`);
    };
    for (const h of fx.hits) {
      const g = last.get(h.event);
      if (g && h.t - g.t <= TOGETHER_MS) g.n++;
      else {
        if (g) done(h.event, g);
        last.set(h.event, { t: h.t, n: 1 });
      }
    }
    for (const [event, g] of last) done(event, g);
  }
  const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const spread = (xs: readonly number[]) => {
    const m = new Map<number, number>();
    for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
    return [...m].sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n}×${k}`).join(" ");
  };
  const ratio = (x: { readonly inside: readonly number[]; readonly outside: readonly number[] }) => mean(x.inside) / mean(x.outside);
  for (const [event, x] of [...groups].filter(([, g]) => g.inside.length >= min).sort((a, b) => (ratio(b[1]) || 0) - (ratio(a[1]) || 0))) {
    console.log(`${event}: ×${ratio(x).toFixed(2)}; inside ${spread(x.inside)}; outside ${spread(x.outside)}`);
    if (list && new RegExp(list).test(event)) console.log(`  ${x.fights.join(" ")}`);
  }
  console.log("EFSIM-DONE inksoul-doubles pass");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main(process.argv.slice(2));
}
