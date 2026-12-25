// Round 128: why the simulation shuts a combo window real players pressed, with every earlier press at its logged frame
// (first-causes.ts's `all` run: unaidedRun `waive`), so nothing here is a late press of the log's own. Per first cause
// with the window gate: what opened the log check's window (its trigger, event and frame), what the simulation's same
// trigger did around then (its firings, and its refusals with their reason), its window events of that key, and then
// what the two sides have different before the opener: the status events (inflictions, consumptions, reactions, bursts)
// and the landings only one side has, the teammates' own attacks marked.
//
// Usage: node scripts/probes/unaided/window-causes.ts --causes <first-causes.jsonl> --out <absolute file> [--back <s>] [ids…]
// A replay and a run per combo operator and fight: under the lock (`--kind single`). Development logs against one target.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadGameData } from "@efsim/data";
import { FPS, type LandedHit } from "@efsim/engine";
import { devFixtures, logBuffReplay, openerWords, stretchAt, unaidedRun } from "@efsim/logs";
import { printHelp } from "../../usage.ts";
import type { CauseRow } from "./first-causes.ts";

const sec = (f: number) => (f / FPS).toFixed(2);
const short = (id: string) => id.replace(/^chr_\d+_/, "");

/** The entries of `a` with no entry of `b` of the same key within `within` frames, one to one, in order. */
function only<T extends { readonly frame: number }>(a: readonly T[], b: readonly T[], key: (x: T) => string, within: number): T[] {
  const left = [...b];
  return a.filter((x) => {
    const i = left.findIndex((y) => key(y) === key(x) && Math.abs(y.frame - x.frame) <= within);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
}

function main(): void {
  const args = process.argv.slice(2);
  const at = (o: string) => (args.includes(o) ? args[args.indexOf(o) + 1] : undefined);
  const [causes, out] = [at("--causes"), at("--out")];
  if (!causes || !out) throw new Error("--causes <first-causes.jsonl> and --out <file> are needed (--help)");
  const back = Number(at("--back") ?? 6) * FPS;
  const ids = args.filter((a, i) => !a.startsWith("--") && !["--causes", "--out", "--back"].includes(args[i - 1] ?? ""));
  const rows = readFileSync(causes, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as CauseRow).filter((r) => r.variant === "all" && (!ids.length || ids.includes(r.log)));
  const data = loadGameData();
  writeFileSync(out, "");
  const say = (s: string) => appendFileSync(out, `${s}\n`);
  for (const row of rows) {
    const mine = (row.refused ?? []).filter((p) => p.gate === "window" && ((p.waived?.own ?? null) === null || (p.waived?.own as number) > 3));
    if (!mine.length) continue;
    const [{ fx }] = devFixtures({ ids: [row.log] }) as [ReturnType<typeof devFixtures>[number]];
    const ops = [...new Set(mine.map((p) => p.operator))];
    const watch = ops.map((o) => `${o}:*`);
    const { replay, ...rest } = logBuffReplay(data, fx, undefined, { probe: { refusals: watch } });
    const lr = { replay, ...rest };
    const name = (op: string) => data.operators[op]?.name ?? op;
    for (const op of ops) {
      const run = unaidedRun(data, row.log, fx, { replay: lr, waive: () => true, watch: op, watchTriggers: watch, landings: true });
      const simHits = run.landings ?? [];
      const checkHits = replay.hits;
      for (const p of mine.filter((x) => x.operator === op)) {
        const key = [`${op}>${p.skillId}`, op].find((k) => stretchAt(replay.windowHistory, k, p.logged)) ?? op;
        const s = stretchAt(replay.windowHistory, key, p.logged);
        const o = s ? [s.first, ...s.refreshes].filter((e) => e.frame <= p.logged).at(-1) : undefined;
        say(`\n=== ${row.log} ${row.category} ${sec(p.logged)} ${short(p.skillId)} ${p.waived?.own === null ? "dropped" : `held ${p.waived?.own}`}; check: ${p.openerClass} ${o ? `${sec(o.frame)} (${p.logged - o.frame} frames before) ${o.by ?? ""} ${openerWords(o, name, op) ?? ""}` : ""}`);
        const [a, b] = [(o?.frame ?? p.logged) - 90, p.logged + 90];
        const near = <T extends { readonly frame: number }>(xs: readonly T[] | undefined) => (xs ?? []).filter((x) => x.frame >= a && x.frame <= b);
        const by = o?.by;
        const mineOnly = <T extends { readonly owner: string; readonly trigger: string }>(x: T) => x.owner === op && (by === undefined || x.trigger === by);
        say(`  sim window: ${(run.windows?.openings ?? []).filter((x) => x.frame >= a - 210 && x.frame <= b).map((x) => `${sec(x.frame)}–${sec(x.until)} ${x.kind} ${x.by ?? ""} ${x.event ?? ""}`).join("; ") || "none"}`);
        say(`  check window: ${(replay.windowEvents ?? []).filter((x) => x.key.startsWith(op) && x.frame >= a - 210 && x.frame <= b).map((x) => `${sec(x.frame)} ${x.kind}${x.ready !== undefined ? ` (ready ${sec(x.ready)})` : ""} ${openerWords(x, name, op) ?? ""}`).join("; ")}`);
        const openers = new Set((data.kits.operators[op]?.triggers ?? []).filter((t) => JSON.stringify(t).includes("openCombo")).map((t) => t.id));
        const words = (rs: readonly { frame: number; owner: string; trigger: string; event: string; reason?: string; detail?: string }[]) => rs.filter((x) => (by ? mineOnly(x) : x.owner === op && openers.has(x.trigger))).map((x) => `${sec(x.frame)} ${x.trigger} ${x.event}${x.reason ? ` ${x.reason} ${(x.detail ?? "").slice(0, 120)}` : ""}`);
        say(`  sim fired: ${words(near(run.firings)).join("; ") || "none"}`);
        say(`  sim refused: ${words(near(run.refusals).filter((x) => x.reason !== "by")).join("; ") || "none"}`);
        say(`  check fired: ${words(near(replay.triggerFirings)).join("; ") || "none"}`);
        say(`  check refused: ${words(near(replay.triggerRefusals).filter((x) => x.reason !== "by")).join("; ") || "none"}`);
        const end = o?.frame ?? p.logged;
        const span = <T extends { readonly frame: number }>(xs: readonly T[]) => xs.filter((x) => x.frame >= end - back && x.frame <= Math.max(end + 3, p.logged));
        const wide = <T extends { readonly frame: number }>(xs: readonly T[]) => xs.filter((x) => x.frame >= end - back - 60 && x.frame <= p.logged + 60);
        const pressed = run.presses.filter((x) => x.logged >= end - back && x.logged <= p.logged && (x.operator === op || x.operator === o?.event?.operator));
        say(`  presses: ${pressed.map((x) => `${short(x.skillId)} ${sec(x.logged)}${x.start !== x.logged ? ` → ${x.start === null ? "dropped" : sec(x.start)}` : ""}${x.as ? ` as ${short(x.as)}` : ""}${x.fillers ? ` +${x.fillers}` : ""}${x.waived ? ` waived ${x.gate} ${x.waived.own ?? "drop"} (${x.words ?? ""})` : ""}`).join("; ")}`);
        const rk = (r: (typeof replay.reactions)[number]) => { const { frame: _f, ...x } = r as { frame: number }; return JSON.stringify(x); };
        const st = (r: (typeof replay.reactions)[number]) => `${sec(r.frame)} ${Object.entries(r).filter(([k]) => k !== "frame").map(([k, v]) => (typeof v === "object" ? `${k}=${JSON.stringify(v)}` : k === "operator" ? name(v as string) : `${k}=${String(v)}`)).join(" ")}`;
        say(`  statuses, check only: ${only(span(replay.reactions), wide(run.reactions ?? []), rk, 10).map(st).join("; ") || "none"}`);
        say(`  statuses, sim only: ${only(span(run.reactions ?? []), wide(replay.reactions), rk, 10).map(st).join("; ") || "none"}`);
        const hk = (h: LandedHit) => `${h.operator}|${h.skillId}|${h.hitId}`;
        const hits = (xs: readonly LandedHit[]) => {
          const m = new Map<string, number[]>();
          for (const h of xs) m.set(`${name(h.operator)} ${h.skillId.replace(/^chr_\d+_/, "")}:${h.hitId}`, [...(m.get(`${name(h.operator)} ${h.skillId.replace(/^chr_\d+_/, "")}:${h.hitId}`) ?? []), h.frame]);
          return [...m].map(([k, fs]) => `${k} ${fs.map(sec).join(",")}`).join("; ") || "none";
        };
        say(`  landings, check only: ${hits(only(span(checkHits), wide(simHits), hk, 10))}`);
        say(`  landings, sim only: ${hits(only(span(simHits), wide(checkHits), hk, 10))}`);
      }
    }
    process.stderr.write(`window-causes: ${row.log}\n`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!printHelp(process.argv.slice(2), import.meta.url)) main();
}
