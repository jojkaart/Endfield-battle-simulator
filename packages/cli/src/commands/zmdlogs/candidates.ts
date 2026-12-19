// `efsim zmdlogs candidates`: a refresh's first stage, the operators' profile lists joined by battle (round 27, the 1.7
// log refresh report point 3; packages/logs/src/candidates.ts).

import { cachedProfile, cachedProfiles, cacheProfile, candidateCategory, candidateLines, chooseCandidates, developmentUploads, devFixtures, exportsCached, fetchProfile, joinProfiles, rawDir, SCREEN_LENGTH_S, SCREEN_PER_ACCOUNT, ZMDLOGS_GAP_MS, type Candidate } from "@efsim/logs";
import { subcommand } from "./subcommand.ts";

export default subcommand({
  name: "candidates",
  replaying: false,
  usage: `  efsim zmdlogs candidates                A log refresh's candidates (docs/accuracy-plan.md "Choosing logs", the list
                                          stage): every cached operator profile list joined by battle (a battle in
                                          several lists shows part of its team), filtered and ranked by need (the most
                                          --with operators, then the operators with the fewest development logs); no
                                          account is named; a battle already a log (development or hold-out) is
                                          dropped unprinted, and one whose lists show an operator without a kit is
                                          dropped before it costs an export (counted)
                [--fetch]                 Download the lists the cache lacks (every operator of the newest tables, the
                                          kitless ones too, so their battles drop; 3.5 s apart; a list the site
                                          lacks, HTTP 404, is said and skipped; NODE_USE_ENV_PROXY=1 behind a proxy)
                [--version <v>] [--with <op>…]  Only battles of that game version (by the list's date) / with every
                                          one of these operators seen; a --with operator without a list (a new
                                          operator's, 404) is not required seen, but the battle must have room for
                                          her (its seen operators fewer than 4), said so; with --with, kit fights
                                          (fightcategory.ts, from the boss key) rank first and the rows show the
                                          category
                [--length a-b] [--per-account n]  The length window (s, default 30-150) / at most n per account,
                                          its development logs counted (default 2)
                [--budget n] [--since <date>]  The loadouts the brief allows: n less the exports screened (cached)
                                          since the date (the refresh's start); the rows are cut there
`,
  options: {
    // Its own since round 40's per-view options (2026-12-18, batch 6: `--fetch` and `--with` were refused as other
    // views' options, though run reads both).
    fetch: { type: "boolean", default: false },
    with: { type: "string", multiple: true, default: [] },
    version: { type: "string" },
    length: { type: "string" },
    "per-account": { type: "string" },
    budget: { type: "string" },
    since: { type: "string" },
  },
  run: async ({ values, data, progress }) => {
    const v = values as typeof values & { readonly fetch?: boolean; readonly with?: readonly string[] };
    // Every operator of the tables, the kitless ones too (the batch-6-mimino report point 3: half of a 20-export budget
    // went to battles with Argent Flow, who had no kit, before the screen saw a roster).
    const operators = Object.keys(data().operators).filter((o) => /^chr_\d{4}_/.test(o)).sort();
    const kitless = new Set(operators.filter((o) => data().kits.operators[o] === undefined));
    if (v.fetch) {
      let fetched = 0;
      for (const op of operators) {
        if (cachedProfile(op) !== null) continue;
        if (fetched++) await new Promise((r) => setTimeout(r, ZMDLOGS_GAP_MS));
        try {
          cacheProfile(op, await fetchProfile(op));
          progress(`fetched ${op}'s profile list once; cached in ${rawDir()}`);
        } catch (e) {
          // A new operator's list: the site had none for Mimino two days after her release (HTTP 404).
          if (!/HTTP 404/.test((e as Error).message)) throw e;
          progress(`no profile list for ${op} on the site yet (HTTP 404): skipped`);
        }
      }
    }
    const held = cachedProfiles();
    if (!held.operators.length) throw new Error(`zmdlogs candidates: no profile list in the cache (${rawDir()}/profiles): --fetch downloads every operator's (${operators.length}, 3.5 s apart)`);
    const lists = held.operators.map((operator) => ({ operator, profile: cachedProfile(operator) }));
    const { candidates, unread } = joinProfiles(lists);
    const length = values.length !== undefined ? values.length.split("-").map(Number) : [...SCREEN_LENGTH_S];
    if (length.length !== 2 || !length.every(Number.isFinite)) throw new Error("--length takes a-b in seconds (30-150)");
    const perAccount = values["per-account"] !== undefined ? Number(values["per-account"]) : SCREEN_PER_ACCOUNT;
    let budget: number | undefined;
    if (values.budget !== undefined) {
      const since = values.since !== undefined ? Date.parse(values.since) : 0;
      if (!Number.isFinite(since)) throw new Error("--since takes a date (2026-12-01)");
      const screened = exportsCached(since);
      budget = Math.max(0, Number(values.budget) - screened);
      progress(`candidates: ${screened} export(s) screened${values.since !== undefined ? ` since ${values.since}` : ""} (the cache): ${budget} of the budget ${values.budget} left`);
    }
    const name = (op: string) => data().operators[op]?.name ?? op;
    const withOps = (v.with ?? []).map((w) => operators.find((o) => o === w || name(o).toLowerCase() === w.toLowerCase()) ?? w);
    const unlisted = withOps.filter((o) => cachedProfile(o) === null);
    if (unlisted.length)
      progress(`candidates: no profile list for ${unlisted.map(name).join(", ")} (the site has none yet?): kept the battles with room for ${unlisted.length === 1 ? "her" : "them"} (fewer than 4 operators seen), ranked kit fights first; the export screen tells which have ${unlisted.length === 1 ? "her" : "them"}`);
    const listless = [...kitless].filter((o) => cachedProfile(o) === null);
    if (listless.length) progress(`candidates: no profile list for ${listless.map(name).join(", ")}, without a kit: battles with ${listless.length === 1 ? "this operator" : "them"} show only at the export screen`);
    const categories = new Map<string, ReturnType<typeof candidateCategory>>();
    const category = (c: Candidate) => {
      if (!categories.has(c.battleId)) categories.set(c.battleId, candidateCategory(data(), c));
      return categories.get(c.battleId) ?? null;
    };
    const devCounts = new Map<string, number>();
    for (const d of devFixtures()) for (const b of d.fx.team) devCounts.set(b.operator, (devCounts.get(b.operator) ?? 0) + 1);
    const { kept, counts } = chooseCandidates(candidates, {
      ...(values.version !== undefined ? { version: values.version } : {}),
      with: withOps,
      unlisted,
      kitless,
      ...(withOps.length ? { category } : {}),
      lengthS: [length[0] as number, length[1] as number],
      perAccount,
      uploads: developmentUploads(rawDir()),
      devCounts,
      ...(budget !== undefined ? { budget } : {}),
    });
    const age = held.oldest !== null ? ` (the oldest fetched ${new Date(held.oldest).toISOString().slice(0, 10)})` : "";
    progress(`candidates: ${held.operators.length} profile list(s) in the cache${age}`);
    return candidateLines(kept, counts, { names: name, unread, lists: held.operators.length, accountsUnknown: candidates.length > 0 && candidates.every((c) => c.account === null), ...(withOps.length ? { category } : {}) }).join("\n");
  },
});
