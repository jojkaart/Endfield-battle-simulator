// The compiler's other output, tried on one hot part: JavaScript specialised to the team for a hit's triggers and every
// condition, in place of core.ts's walk over the tables. Ids, bounds and flags are literals, a filter's answer per
// trigger is known, and a condition is an expression in the trigger that asks it. Anything it has no short form for
// calls the core's own `act`. Same results as the tables (run.ts `match --generated`); run.ts `bench` compares the two.
import { CONTROLLED, IN_ELEMENT, IN_END, IN_STACKS, QF_TRIGGER, STAGGER_UNTIL, VU_END, VU_STACKS, type GeneratedCode, type Internals } from "./core.ts";
import * as M from "./model.ts";
import type { Model } from "./model.ts";

const F_ALL = 0;
const F_AFTER = 4;

/** The module's text: a function of the core's internals giving its trigger lists and conditions. */
export function generatedSource(model: Model): string {
  const I = (k: string) => model.i[k] as Int32Array;
  const [code, list0, listeners, trIf, trFlags, trDelay, trOwner, trActs0, trActs1] = [I("code"), I("list0"), I("listeners"), I("trIf"), I("trFlags"), I("trDelay"), I("trOwner"), I("trActs0"), I("trActs1")];
  const [acKind, acIf, acA, acB, acC, bfValue, hitFrames0, hitFrames1, frames, hitFixed, listBase] = [I("acKind"), I("acIf"), I("acA"), I("acB"), I("acC"), I("bfValue"), I("hitFrames0"), I("hitFrames1"), I("frames"), I("hitFixed"), I("listBase")];
  const live = (def: number) => `(dfCount[${def}] !== 0 && buffLive(${def}, frame))`;
  const expr = (c: number): string => {
    const [a, b, d] = [code[c + 1] as number, code[c + 2] as number, code[c + 3] as number];
    const kids = () => Array.from({ length: a }, (_, i) => code[c + 2 + i] as number);
    switch (code[c]) {
      case M.C_TRUE:
        return "true";
      case M.C_FALSE:
        return "false";
      case M.C_ALL:
        return a === 0 ? "true" : `(${kids().map(expr).join(" && ")})`;
      case M.C_ANY:
        return a === 0 ? "false" : `(${kids().map(expr).join(" || ")})`;
      case M.C_NOT:
        return `!${expr(a)}`;
      case M.C_BUFF:
        return live(a);
      case M.C_LAYERS: {
        // The live count bounds the layers: under the least asked for, nothing is walked.
        const n = `buffLayers(${a}, frame)`;
        return `(${b > 0 ? `dfCount[${a}] >= ${b} && ${n} >= ${b}` : "true"}${d < M.INF ? ` && ${n} < ${d}` : ""})`;
      }
      case M.C_ENEMY_BUFF:
        return a === 0 ? "false" : `(${kids().map(live).join(" || ")})`;
      case M.C_STATUS:
        return `(rsLevel[${a}] > 0 && rsEnd[${a}] > frame)`;
      case M.C_PHYSICAL:
        return `phEnd[${a}] > frame`;
      case M.C_VULN:
        return `((N[${VU_END}] > frame ? N[${VU_STACKS}] : 0) >= ${a})`;
      case M.C_INFLICTION:
        return `(N[${IN_ELEMENT}] === ${a} && N[${IN_END}] > frame && N[${IN_STACKS}] >= ${b})`;
      case M.C_CONSUMED:
        return `consumed >= ${a}`;
      case M.C_CONTROLLED:
        return `N[${CONTROLLED}] === ${a}`;
      case M.C_STAGGERED:
        return `N[${STAGGER_UNTIL}] > frame`;
      default:
        throw new Error(`codegen: condition op ${code[c]}`);
    }
  };
  /** A trigger's actions; null: the core's `act`. */
  const actions = (t: number): string | null => {
    const out: string[] = [];
    for (let a = trActs0[t] as number; a < (trActs1[t] as number); a++) {
      const x = acA[a] as number;
      let body: string;
      if (acKind[a] === M.A_BUFF) {
        const list = (listBase[M.E_BUFF_APPLIED] as number) + x;
        const heard = list0[list] !== list0[list + 1];
        const apply = `addBuff(${x}, frame)`;
        body = `${(bfValue[x] as number) >= 0 ? "regs(e, frame); " : ""}${heard ? `if (${apply}) tell(${list}, ${M.E_BUFF_APPLIED}, ${trOwner[t]}, 1, ${x}, 0, 0);` : `${apply};`}`;
      } else if (acKind[a] === M.A_HITS && acC[a] === 1 && (acB[a] as number) === x + 1 && (hitFixed[x] as number) < 0 && (hitFrames1[x] as number) - (hitFrames0[x] as number) === 1 && frames[hitFrames0[x] as number] === 0) {
        body = `landHit(${x}, ${trOwner[t]}, -1, frame, 1, ${QF_TRIGGER}, 0, -1, -1);`;
      } else return null;
      out.push((acIf[a] as number) >= 0 ? `if (${expr(acIf[a] as number).replaceAll("consumed", "0")}) { ${body} }` : body);
    }
    return out.join("\n      ");
  };
  const hears: string[] = [];
  const from = listBase[M.E_HIT] as number;
  const to = listBase[M.E_CAST] as number;
  const bodies = new Map<string, string>();
  const functions: string[] = [];
  for (let list = from; list < to; list++) {
    const mine = [...listeners.subarray(list0[list], list0[list + 1])];
    // A crit list is short and hot; a delayed trigger or one that acts before damage stays with the tables.
    if (mine.length === 0 || mine.some((t) => (trDelay[t] as number) >= 0 || (trFlags[t] as number) & (M.T_BEFORE | M.T_BY_CONTROLLED))) continue;
    const key = mine.join(",");
    if (!bodies.has(key)) {
      const name = `list_${bodies.size}`;
      bodies.set(key, name);
      const asked = mine.filter((t) => (trIf[t] as number) >= 0);
      functions.push(
        `  function ${name}(e, filter, origin, originKind, frame) {`,
        `    if (filter !== ${F_ALL} && filter !== ${F_AFTER}) return;`,
        ...asked.map((t) => `    const on${t} = ${expr(trIf[t] as number).replaceAll("consumed", "0")};`),
        ...mine.map((t) => {
          const own = actions(t) ?? `act(${t}, e, origin, originKind, frame);`;
          const note = `// ${model.names.trigs[t]?.owner} ${model.names.trigs[t]?.id}`;
          return (trIf[t] as number) >= 0 ? `    ${note}\n    if (on${t}) {\n      ${own}\n    }` : `    ${note}\n    {\n      ${own}\n    }`;
        }),
        "  }",
      );
    }
    hears.push(`  hears[${list}] = ${bodies.get(key)};`);
  }
  // Every condition a table names, by its node.
  const roots = new Set<number>();
  for (const k of ["trIf", "acIf", "hitExtraIf", "skAvailable", "jmIf"]) for (const c of I(k)) if (c >= 0) roots.add(c);
  for (let p = 1; p < I("apps").length; p += 5) if ((I("apps")[p] as number) >= 0) roots.add(I("apps")[p] as number);
  for (let p = 2; p < I("hitBuffs").length; p += 3) if ((I("hitBuffs")[p] as number) >= 0) roots.add(I("hitBuffs")[p] as number);
  acKind.forEach((k, a) => k === M.A_JUDGE_JUMP && (I("acValue")[a] as number) >= 0 && roots.add(I("acValue")[a] as number));
  for (let c = 0; c < code.length; c++) if (code[c] === M.V_IF && code[c + 1] !== undefined && (code[c + 1] as number) < c) roots.add(code[c + 1] as number);
  const conds = [...roots].map((c) => {
    try {
      return `  conds[${c}] = (frame, consumed) => ${expr(c)};`;
    } catch {
      return ""; // a number that only looked like a V_IF's condition
    }
  });
  return [
    '"use strict";',
    "const { N, dfCount, rsLevel, rsEnd, phEnd } = inside.arrays;",
    "const { buffLive, buffLayers, addBuff, tell, landHit, act, regs } = inside.calls;",
    `const hears = new Array(${list0.length}).fill(null);`,
    `const conds = new Array(${code.length}).fill(null);`,
    ...functions,
    ...hears,
    ...conds.filter((x) => x !== ""),
    "return { hears, conds };",
  ].join("\n");
}

/** The team's module, built: what createCore takes as `generate`. */
export function generate(model: Model, inside: Internals): GeneratedCode {
  return new Function("inside", generatedSource(model))(inside) as GeneratedCode;
}
