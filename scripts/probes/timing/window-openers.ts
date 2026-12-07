// Round 59 (agent B): does the game show an icon for each kind of combo window the replay opens? An operator's
// combo window openings (BuffReplay.windowHistory) by kind: the kit trigger that opened each (WindowEvent.by), the
// operator's own state buffs active then (--state: Liino's vocalist_stance or cosmovoice_amp), and the replay's event
// at the opening's frame that the trigger's `on` matches (a reaction, a consumption, a burst: its status or element,
// forced or not, and who made it; ReactionRecord). Each opening holds the icon from its frame (or the combo's ready
// frame, later) to the next opening, the first press or the stretch's end: a segment. Per kind, the segments a press
// of the operator ended (and of those, the ones pressed with no other operator's icon up), and the segments in which
// another operator's combo was pressed with a newer icon than this one: under the oldest-first queue (in-game test
// 126) one key fires the oldest icon, so a press of a newer icon while this one was up is evidence this one wasn't
// ("passed over"; not counted where the operator's own press followed within SAME_SLOWDOWN world frames, the
// placement's order inside one slow-down, combo-order.ts; nor a press whose own window the replay found shut, its age
// unknown). A kind the game shows is pressed from; one it doesn't is passed over and never pressed from.
// Usage: node scripts/probes/timing/window-openers.ts --operator <op> [--state <buff,…>] [--by-operator] [--list]
//          [--assume <id>=<reading>…] [ids…]
//   (--by-operator: the kinds name the event's operator instead of its status; --list: every segment, its kind, how
//   it ended and the presses that passed it over; no ids: every development log with the operator; more than ten
//   logs: node scripts/with-lock.ts --name window-openers --kind single node scripts/probes/timing/window-openers.ts
//   …). The hold-outs aren't read.
import { loadGameData, operatorId } from "@efsim/data";
import { devFixtures, fixtureData, logBuffReplay, worldFramesBetween, type WindowStretchRecord } from "@efsim/logs";
import { secondsOf, windowCombos, type WindowEvent } from "@efsim/engine";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const args = process.argv.slice(2);
const valueOf = (flag: string) => {
  const at = args.indexOf(flag);
  return at >= 0 ? args[at + 1] : undefined;
};
const VALUED = new Set(["--operator", "--state", "--assume"]);
const opName = valueOf("--operator");
if (!opName) throw new Error("window-openers: --operator <op> (a name or an id)");
const stateBuffs = (valueOf("--state") ?? "").split(",").filter(Boolean);
const byOperator = args.includes("--by-operator");
const list = args.includes("--list");
const assume = Object.fromEntries(args.flatMap((a, i) => (args[i - 1] === "--assume" ? [a.split("=") as [string, string]] : [])));
const ids = args.filter((a, i) => !a.startsWith("--") && !VALUED.has(args[i - 1] ?? ""));
/** The operator's own press this many world frames after a passing press: one slow-down, the placement's order. */
const SAME_SLOWDOWN = 3;

const raw = loadGameData();
const op = raw.operators[opName] ? opName : operatorId(raw, opName);
const s = (f: number) => secondsOf(f).toFixed(2);
const OPENS = new Set<WindowEvent["kind"]>(["opened", "refreshed", "replaced", "forced", "ahead"]);
/** The trigger `on` event kinds and the ReactionRecord kinds they match. */
const RECORD_KINDS: Record<string, readonly string[]> = { reaction: ["reaction"], statusConsumed: ["statusConsumed"], consumed: ["consumed"], burst: ["burst"], physical: ["physical"], shatter: ["shatter"] };

interface Tally {
  segments: number;
  pressed: number;
  pressedAlone: number;
  passedOver: number;
  passes: number;
  inCooldown: number;
  logs: Set<string>;
}
const tallies = new Map<string, Tally>();
const tallyOf = (k: string) => tallies.get(k) ?? (tallies.set(k, { segments: 0, pressed: 0, pressedAlone: 0, passedOver: 0, passes: 0, inCooldown: 0, logs: new Set() }), tallies.get(k) as Tally);
const lines: string[] = [];

for (const { short, fx } of devFixtures(ids.length ? { ids } : {})) {
  if (!fx.team.some((b) => b.operator === op)) continue;
  const d = fixtureData(raw, fx);
  const name = (o: string) => d.operators[o]?.name ?? o;
  const kit = d.kits.operators[op];
  const { replay } = logBuffReplay(d, fx, Object.keys(assume).length ? { assume } : {});
  const history = replay.windowHistory ?? [];
  const ops = fx.team.map((b) => b.operator);
  const combos = new Map(ops.map((o) => [o, windowCombos(d.kits.operators[o]).map((x) => x.skillId)]));
  const readyOf = (o: string, f: number) => {
    const st = replay.stateAt(f);
    const xs = combos.get(o) ?? [];
    return st && xs.length ? Math.min(...xs.map((id) => st.readyAt[id] ?? 0)) : 0;
  };
  const opOf = (k: string) => k.split(">")[0] as string;
  const openingsOf = (w: WindowStretchRecord) => [w.first, ...w.refreshes].filter((e) => OPENS.has(e.kind));
  // Every other operator's logged combo press with its icon's age: its window's latest opening before it (or its
  // combo's ready frame, later); null where the replay found it shut (a forced window).
  const others = replay.made
    .filter((m) => m.window !== undefined && !m.cast.unlogged && m.cast.operator !== op)
    .map((m) => {
      const o = m.cast.operator;
      const w = history.find((x) => opOf(x.key) === o && x.presses.some((p) => p.frame === m.frame));
      const latest = w && w.first.kind !== "forced" ? openingsOf(w).filter((e) => e.frame <= m.frame).at(-1) : undefined;
      return { frame: m.frame, operator: o, since: latest ? Math.max(latest.frame, readyOf(o, m.frame - 1)) : null };
    });
  const iconsUp = (f: number) =>
    history.filter((w) => opOf(w.key) !== op && w.first.kind !== "forced" && w.first.frame < f && w.end.frame >= f && !w.presses.some((p) => p.frame < f) && readyOf(opOf(w.key), f - 1) <= f).length;
  const stateWords = (f: number) => {
    if (!stateBuffs.length) return "";
    const on = (replay.stateAt(f)?.buffs ?? []).filter((b) => b.owner === op && stateBuffs.includes(b.id)).map((b) => b.id);
    return on.length ? [...new Set(on)].sort().join("+") : "none of --state";
  };
  // An opening's kind: its trigger, the state, the event at its frame its trigger's `on` matches.
  const kindOf = (e: WindowEvent): string => {
    if (e.kind === "forced" || e.kind === "ahead") return e.kind;
    const trigger = kit?.triggers?.find((t) => t.id === e.by);
    const on = (trigger?.on as { event?: string } | undefined)?.event ?? "";
    const want = RECORD_KINDS[on];
    const rec = replay.reactions.find((r) => r.frame === e.frame && (!want || want.includes(r.kind))) as { kind: string; operator?: string; status?: string; element?: string; forced?: boolean; consumed?: unknown } | undefined;
    const forced = rec && ((rec.kind === "reaction" && rec.consumed === null) || rec.forced) ? " forced" : "";
    const what = rec ? (byOperator ? `by ${rec.operator === op ? "self" : name(rec.operator ?? "?")}${forced}` : `${rec.kind} ${rec.status ?? rec.element ?? ""}${forced}`) : `${on || "?"} (no record at its frame)`;
    const state = stateWords(e.frame);
    return `${e.by ?? "?"}${state ? ` | ${state}` : ""} | ${what.replace(/ {2,}/g, " ").trim()}`;
  };
  for (const w of history.filter((x) => opOf(x.key) === op)) {
    const openings = openingsOf(w);
    const firstPress = w.presses[0]?.frame;
    const ready = readyOf(op, w.first.frame);
    openings.forEach((e, i) => {
      if (firstPress !== undefined && e.frame > firstPress) return;
      const next = openings[i + 1]?.frame;
      const end = Math.min(next ?? Infinity, firstPress ?? Infinity, w.end.frame);
      const from = Math.max(e.frame, ready);
      const k = kindOf(e);
      const t = tallyOf(k);
      t.segments++;
      t.logs.add(short);
      const pressedHere = firstPress !== undefined && end === firstPress && (next === undefined || next > firstPress);
      if (pressedHere) {
        t.pressed++;
        if (iconsUp(firstPress) === 0) t.pressedAlone++;
      }
      if (from >= end && !pressedHere) {
        t.inCooldown++;
        if (list) lines.push(`${short} ${s(e.frame)} ${k}: ran to ${s(end)} inside the cooldown (ready ${s(ready)})`);
        return;
      }
      // Presses of a newer icon while this one was up (not the placement's order inside one slow-down).
      const passing = others.filter((p) => p.since !== null && p.frame > from && p.frame <= end && p.since > from && !(pressedHere && worldFramesBetween(replay, p.frame, firstPress) <= SAME_SLOWDOWN));
      if (passing.length) {
        t.passedOver++;
        t.passes += passing.length;
      }
      if (list) lines.push(`${short} ${s(e.frame)}${from > e.frame ? ` (up ${s(from)})` : ""}–${s(end)} ${k}: ${pressedHere ? `pressed ${s(firstPress)}${iconsUp(firstPress) ? " (other icons up)" : " (alone)"}` : end === w.end.frame ? `ended (${w.end.how})` : "refreshed"}${passing.length ? `; passed over by ${passing.map((p) => `${name(p.operator)} ${s(p.frame)} (icon ${s(p.since as number)})`).join(", ")}` : ""}`);
    });
  }
  process.stderr.write(`window-openers ${short}\n`);
}

if (list) process.stdout.write(`${lines.join("\n")}\n\n`);
process.stdout.write(
  `${raw.operators[op]?.name ?? op}'s combo window openings over the development logs${Object.keys(assume).length ? ` under ${JSON.stringify(assume)}` : ""} (a segment: from an opening, or its combo's ready frame, to the next opening, the first press or the end):\n  kind: segments (logs), pressed from it (alone: no other icon up), passed over (another operator's newer icon pressed while it was up; the presses), ran out in the cooldown\n`,
);
for (const [k, t] of [...tallies].sort((a, b) => b[1].segments - a[1].segments))
  process.stdout.write(`  ${k}: ${t.segments} (${t.logs.size}), pressed ${t.pressed} (alone ${t.pressedAlone}), passed over ${t.passedOver} (${t.passes}), in the cooldown ${t.inCooldown}\n`);
