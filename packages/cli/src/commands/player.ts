// efsim player: the rule driver's player profiles (engine policyplayer.ts, docs/design/rules.md "The player model"),
// and which cue class each rule of a list makes the player watch.

import { CUE_CLASSES, cueSigns, describeCue, PLAYER_PROFILES, type PlayerProfile } from "@efsim/engine";
import { command } from "../command.ts";
import { table } from "../format.ts";
import { hardCueLines, listClasses, PLAYER_NAMES, profileRows, readPlayer } from "../player.ts";
import { readRuleList } from "../rules.ts";

export default command({
  name: "player",
  usage: `  efsim player [<rules.json>…]            The player profiles the rule-playing commands take (--player): per cue
                                          class (what the player must notice) the delay's median, mean, 90th
                                          and 99th percentiles and the share of onsets missed at first; then
                                          each rule's cue classes, how each visible state
                                          a cue reads shows on screen (the kit's visible "why": Si's Artful
                                          Intent is her battle-skill button showing Initial Stroke), and the hard
                                          cues (corner bars, timers) it leans on
                [--player ${PLAYER_NAMES.join("|")}|<profile.json>]  Only this profile (default every named one)
`,
  options: {
    player: { type: "string" },
  },
  run: async (ctx) => {
    const { values, args } = ctx;
    if (values.player === "tight") return "player tight: the driver's one uniform delay (--reaction, default 0.3 s, ± 50%) for every cue: no classes (the examples', tests' and team-ab's numbers).";
    const one = readPlayer(values.player);
    const profiles: readonly PlayerProfile[] = one ? [one] : Object.values(PLAYER_PROFILES);
    const lines: string[] = ["player tight: the driver's one uniform delay (--reaction, default 0.3 s, ± 50%) for every cue, no classes (the default of every command: the examples', tests' and team-ab's numbers)."];
    for (const p of profiles) {
      lines.push("", `player ${p.name}: ${p.note ?? ""}`);
      lines.push(table(["class", "median s", "mean s", "90% s", "99% s", "missed at first"], profileRows(p), ["l", "r", "r", "r", "r", "r"]));
      lines.push("gauge: that long only while the list wants a combo that is up; else as fast as an icon (docs/design/rules.md \"Where the player looks\")");
      lines.push(`timers (since): the perceived seconds off by ${(p.timerError * 100).toFixed(0)}% (sd, both ways); no delay over ${p.maxSeconds} s`);
    }

    for (const file of args) {
      const list = readRuleList(file);
      lines.push("", `${file}:`);
      const cueOf = (rule: number) => list.rules[rule - 1]?.when ?? { combo: "?" };
      lines.push(table(["#", "reads", "cue"], listClasses(list).map((r) => [String(r.rule), r.leaves.join(", "), describeCue(ctx.data(), cueOf(r.rule))]), ["r", "l", "l"]));
      // How each visible state a cue reads shows on screen (engine cueSigns, the kit's `visible.why`; round 72).
      const signs = new Map<string, number[]>();
      for (const r of listClasses(list)) for (const s of cueSigns(ctx.data(), cueOf(r.rule))) signs.set(s, [...(signs.get(s) ?? []), r.rule]);
      if (signs.size) lines.push("On screen (the states the cues read, as the kit says they show):", ...[...signs].map(([s, rules]) => `  ${s} (rule${rules.length === 1 ? "" : "s"} ${rules.join(", ")})`));
      const hard = hardCueLines(list);
      lines.push(hard.length ? `Hard cues: ${hard.join("; ")}.` : "Hard cues: none (no corner bar, no timer).");
    }
    lines.push("", `Classes: ${CUE_CLASSES.join(", ")} (docs/design/rules.md "The player model").`);
    return lines.join("\n");
  },
});
