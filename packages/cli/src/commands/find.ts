// efsim find: operator, weapon, gear and enemy IDs by name.

import { command } from "../command.ts";
import { find } from "../commands.ts";
import { table } from "../format.ts";
import { reachClass } from "@efsim/engine";

export default command({
  name: "find",
  usage: `  efsim find <text>                       Look up operator, weapon, gear and enemy IDs by name
  efsim find --operators                  Every operator with a kit: id, display name (ids name the
                                          internal name: Arcane is chr_0032_lizhiyan; in a script
                                          operatorId(data, "Arcane") from @efsim/data) and reach (her basic
                                          attack's: melee, ranged, far past 10 m, with its cast distance where
                                          the data sets one; timeline/reach.ts reachClass)
`,
  options: { operators: { type: "boolean", default: false } },
  run: (ctx) => {
    if (ctx.values.operators) {
      const d = ctx.data();
      const rows = Object.values(d.operators)
        .filter((o) => d.kits.operators[o.id])
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((o) => {
          // Round 25 (the Liino-reach report point 3): who stands where, for a question by operator class.
          const r = d.skills[`${o.id}_attack1`]?.timing?.reach;
          const cls = reachClass(d, o.id);
          return [o.id, o.name, cls === null ? "?" : `${cls}${r?.distance !== undefined ? ` (${r.distance} m)` : ""}`];
        });
      return table(["id", "name", "reach"], rows);
    }
    ctx.need(1);
    return find(ctx.data(), ctx.args[0] as string);
  },
});
