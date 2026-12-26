// Probe (scripts/probes/README.md): round 51 (energy): every kit skill's team energy (KitSkill.teamEnergy) against the
// compiled SkillData's (compileSkill: buff_common_obtain_ultimate_sp's frame, whether it sits in a spawned file, the
// spawn path, a branch). A part in a spawned entity's or projectile's file is `detached` (its own timeline: a cut of the
// cast after the spawn still gives it); an explicit kit teamEnergy overrides the compiled one. Round 51 found kits that
// dropped the flag unseen (Arcane's, Laevatain's and Si's battle skills); since round 52 kitMatch compares it too, and a
// kit keeping such a part on the cast says why in its dataOverride.teamEnergy (Xaihi, Last Rite, Camille, Whiten: the
// four --flagged lists).
//
//   node scripts/probes/resources/team-energy-detached.ts [--flagged]
//
// --flagged: only the skills whose data part is detached and whose kit part isn't. Data parts read
// `<frame>[D][?][<file> via <spawn path>]` (D detached, ? on a branch).
import { compileSkill, loadGameData } from "@efsim/data";
import { printHelp } from "../../usage.ts";

if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);

const flaggedOnly = process.argv.includes("--flagged");
const data = loadGameData();
for (const [op, kit] of Object.entries(data.kits.operators)) {
  for (const s of kit?.skills ?? []) {
    const c = compileSkill(s.skillId);
    const parts = c?.teamEnergy ?? [];
    const kitParts = s.teamEnergy ?? [];
    if (!parts.length && !kitParts.length) continue;
    const d = parts.map((p) => `${p.frame}${p.detached ? "D" : ""}${p.branch.length ? "?" : ""}[${p.file.replace(/^chr_\d+_[a-z0-9]+_/, "")} via ${p.via.join(" | ")}]`).join(" ");
    const k = kitParts.map((p) => `${p.frame}${p.launch !== undefined ? "D" : ""}`).join(" ");
    const flagged = parts.some((p) => p.detached) && kitParts.length > 0 && !kitParts.some((p) => p.launch !== undefined);
    if (flaggedOnly && !flagged) continue;
    process.stdout.write(`${op} ${s.skillId}: kit ${k || "(at cast)"} | data ${d}${flagged ? "  <-- data detached, kit not" : ""}\n`);
  }
}
