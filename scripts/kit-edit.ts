// Structural edits of a hand-formatted JSON file (a kit, the schema), writing back only the changed node's lines in the
// file's own style (round 32, round 31's own report point 2: merging two of Tangtang's triggers took a line-based
// scratch script and two attempts, about 15 minutes, because `JSON.stringify(kit, null, 2)` rewrites the whole file:
// the kits keep inline objects such as `"reading": { "assumption": …, "reading": … }` and one-line arrays).
//
// Usage: node scripts/kit-edit.ts <file.json> <path> (--set <json> | --delete | --insert <json> | --move <to-path>)
//                                 [--dry-run]
//
// <path>: jq-like, from the root: `.triggers`, `.triggers[3]`, `.triggers[id=olden_stare_dive].actions[0]` (an
// array's element by its "id", or by another field: `[event=hit]`, the first match), `.buffs[-1]` (the last).
// Several nodes (round 56, the round-55-typhoeus-team report point 5): `[*]` every element, `[?field=value]` every
// element whose field is the value (a dotted field reads inside it; several in a row: all of them), e.g.
// `.triggers[*].actions[?kind=openCombo][?reading.reading=trigger]` with `--set` sets a member on each; the edit runs
// on each node the pattern names (it prints them), refuses a pattern that names nothing and a --move of several.
// Without touching the file: `node scripts/tried.ts new <slug> --kit-edit '<file.json> <path> --set <json>'` keeps
// the edit as a tried diff, and `npm run measure -- --variant-patch` measures that diff.
//   --set <json>      replace the value there (an object's missing key: a new member at its end)
//   --delete          remove it (an object's member or an array's element, with its separator)
//   --insert <json>   into an array: before the element the path names, or at the end when it names the array
//   --move <to-path>  move it (its text as written, re-indented): before the element <to-path> names, at the end of
//                     the array it names, or as an object's member when it ends in a key (`.x.newKey`); <to-path> is
//                     read in the file as it is after the removal
//   --dry-run         print the changed lines (- old, + new) and write nothing
// A new value is written inline where the value it replaces was inline, else expanded (objects one member a line,
// arrays of objects one element a line, an array of plain values on one line where it fits in 120 columns). After the
// edit the file is parsed again and must equal the parsed original with the same change made (else nothing is
// written): an edit never changes anything else. Then `npx vitest run tests/kits.test.ts` (the schema) and, for a
// trigger's change, `npm run smoke` and `node scripts/team-ab.ts --base <ref>` as for any kit change.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { printHelp } from "./usage.ts";

/** A parsed JSON value with its text span ([start, end) in the file) and, for a container, its children. */
export interface Node {
  readonly start: number;
  readonly end: number;
  readonly kind: "object" | "array" | "value";
  /** An object's members (key, the key's start, the value) or an array's elements (key null). */
  readonly children: readonly { readonly key: string | null; readonly keyStart: number; readonly value: Node }[];
}

/** The file's text parsed with every value's span. */
export function parseSpans(text: string): Node {
  let i = 0;
  const ws = () => {
    while (i < text.length && /\s/.test(text[i] as string)) i++;
  };
  const str = () => {
    const s = i;
    i++;
    while (text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
    i++;
    return JSON.parse(text.slice(s, i)) as string;
  };
  const value = (): Node => {
    ws();
    const start = i;
    const c = text[i];
    if (c === "{" || c === "[") {
      const close = c === "{" ? "}" : "]";
      i++;
      const children: { key: string | null; keyStart: number; value: Node }[] = [];
      ws();
      if (text[i] === close) {
        i++;
        return { start, end: i, kind: c === "{" ? "object" : "array", children };
      }
      for (;;) {
        ws();
        const keyStart = i;
        let key: string | null = null;
        if (c === "{") {
          key = str();
          ws();
          if (text[i] !== ":") throw new Error(`kit-edit: expected ":" at ${i}`);
          i++;
        }
        children.push({ key, keyStart, value: value() });
        ws();
        if (text[i] === ",") i++;
        else if (text[i] === close) {
          i++;
          return { start, end: i, kind: c === "{" ? "object" : "array", children };
        } else throw new Error(`kit-edit: expected "," or "${close}" at ${i}`);
      }
    }
    if (c === '"') str();
    else while (i < text.length && /[^\s,\]}]/.test(text[i] as string)) i++;
    return { start, end: i, kind: "value", children: [] };
  };
  const root = value();
  ws();
  if (i !== text.length) throw new Error(`kit-edit: text after the root value at ${i}`);
  return root;
}

/** A path's segments: a key, an index (negative from the end), or the first element whose field has a value. */
export type Segment = { readonly key: string } | { readonly index: number } | { readonly field: string; readonly value: string };

export function parsePath(path: string): Segment[] {
  const out: Segment[] = [];
  const re = /\.([A-Za-z_$][\w$]*)|\["([^"]+)"\]|\[(-?\d+)\]|\[([A-Za-z_$][\w$]*)=([^\]]+)\]/gy;
  let m: RegExpExecArray | null;
  let at = 0;
  while (at < path.length && (re.lastIndex = at, (m = re.exec(path)))) {
    if (m[1] !== undefined || m[2] !== undefined) out.push({ key: (m[1] ?? m[2]) as string });
    else if (m[3] !== undefined) out.push({ index: Number(m[3]) });
    else out.push({ field: m[4] as string, value: m[5] as string });
    at = re.lastIndex;
  }
  if (at !== path.length) throw new Error(`kit-edit: can't read the path ${path} from ${path.slice(at)} (.key, [n], [field=value])`);
  return out;
}

/** The child index a segment names in a node (parsed value `v` beside it), or -1. */
function childIndex(node: Node, v: unknown, seg: Segment): number {
  if ("key" in seg) return node.kind === "object" ? node.children.findIndex((c) => c.key === seg.key) : -1;
  if (node.kind !== "array") return -1;
  if ("index" in seg) return seg.index < 0 ? node.children.length + seg.index : seg.index < node.children.length ? seg.index : -1;
  return (v as unknown[]).findIndex((x) => x !== null && typeof x === "object" && String((x as Record<string, unknown>)[seg.field]) === seg.value);
}

/** The chain of (container, its parsed value, child index) down a path; the last names the target. */
function walk(root: Node, parsed: unknown, segs: readonly Segment[], path: string): { node: Node; value: unknown; index: number }[] {
  const chain: { node: Node; value: unknown; index: number }[] = [];
  let [node, v] = [root, parsed];
  for (const [n, seg] of segs.entries()) {
    const k = childIndex(node, v, seg);
    chain.push({ node, value: v, index: k });
    if (k < 0) {
      if (n === segs.length - 1) break;
      throw new Error(`kit-edit: ${path}: nothing at ${JSON.stringify(seg)}`);
    }
    v = node.kind === "object" ? (v as Record<string, unknown>)[node.children[k]?.key as string] : (v as unknown[])[k];
    node = node.children[k]?.value as Node;
  }
  return chain;
}

const lineStart = (text: string, at: number) => text.lastIndexOf("\n", at - 1) + 1;
const indentAt = (text: string, at: number) => /^[ \t]*/.exec(text.slice(lineStart(text, at)))?.[0] ?? "";

/** A value written inline, as the kits write one (`{ "a": 1 }`, `[1, 2]`). */
export function inline(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(inline).join(", ")}]`;
  if (v !== null && typeof v === "object") {
    const e = Object.entries(v);
    return e.length ? `{ ${e.map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`).join(", ")} }` : "{}";
  }
  return JSON.stringify(v);
}

/** A value written expanded at an indent (its first line not indented): see the header. */
export function expanded(v: unknown, indent: string): string {
  const inner = `${indent}  `;
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    const plain = v.every((x) => x === null || typeof x !== "object");
    if (plain && indent.length + inline(v).length <= 120) return inline(v);
    return `[\n${v.map((x) => `${inner}${expanded(x, inner)}`).join(",\n")}\n${indent}]`;
  }
  if (v !== null && typeof v === "object") {
    const e = Object.entries(v);
    if (!e.length) return "{}";
    return `{\n${e.map(([k, x]) => `${inner}${JSON.stringify(k)}: ${expanded(x, inner)}`).join(",\n")}\n${indent}}`;
  }
  return JSON.stringify(v);
}

/** A node's text moved from one indent to another: every line after its first shifted by the difference. */
function reindent(nodeText: string, from: string, to: string): string {
  return nodeText
    .split("\n")
    .map((l, i) => (i === 0 ? l : l.startsWith(from) ? to + l.slice(from.length) : l))
    .join("\n");
}

/** The separator between a container's elements (from its first two, else by whether it spans lines). */
function separator(text: string, c: Node): string {
  const [a, b] = c.children;
  if (a && b) return text.slice(a.value.end, b.keyStart);
  const multi = text.slice(c.start, c.end).includes("\n");
  return multi ? `,\n${a ? indentAt(text, a.keyStart) : `${indentAt(text, c.start)}  `}` : ", ";
}

/** The text with the child `k` of container `c` removed, with its separator. */
function removeChild(text: string, c: Node, k: number): string {
  const n = c.children.length;
  const ch = c.children[k] as Node["children"][number];
  if (n === 1) return text.slice(0, c.start + 1) + text.slice(c.end - 1);
  if (k === n - 1) return text.slice(0, (c.children[k - 1] as Node["children"][number]).value.end) + text.slice(ch.value.end);
  return text.slice(0, ch.keyStart) + text.slice((c.children[k + 1] as Node["children"][number]).keyStart);
}

/** The text with an element (or member) text inserted into container `c` before child `k` (k = length: at its end). */
function insertChild(text: string, c: Node, k: number, make: (indent: string, inlineStyle: boolean) => string): string {
  const n = c.children.length;
  const multi = text.slice(c.start, c.end).includes("\n") || n === 0;
  const sep = separator(text, c);
  const indent = n ? indentAt(text, (c.children[0] as Node["children"][number]).keyStart) : `${indentAt(text, c.start)}  `;
  const inlineStyle = n > 0 && !text.slice(c.start, c.end).includes("\n");
  const item = make(indent, inlineStyle);
  if (n === 0) {
    const close = indentAt(text, c.start);
    return inlineStyle || !multi ? text.slice(0, c.start + 1) + item + text.slice(c.end - 1) : `${text.slice(0, c.start + 1)}\n${indent}${item}\n${close}${text.slice(c.end - 1)}`;
  }
  if (k >= n) {
    const last = c.children[n - 1] as Node["children"][number];
    return text.slice(0, last.value.end) + sep + item + text.slice(last.value.end);
  }
  const at = (c.children[k] as Node["children"][number]).keyStart;
  return text.slice(0, at) + item + sep + text.slice(at);
}

/** One edit, on the text and on its parsed value alike. */
export type Edit = { readonly op: "set"; readonly path: string; readonly value: unknown } | { readonly op: "delete"; readonly path: string } | { readonly op: "insert"; readonly path: string; readonly value: unknown } | { readonly op: "move"; readonly path: string; readonly to: string };

/** The edited text; throws when the path names nothing or the result isn't the parsed original with the edit made. */
export function editText(text: string, e: Edit): string {
  const parsed = JSON.parse(text) as unknown;
  const segs = parsePath(e.path);
  if (!segs.length) throw new Error("kit-edit: the path names the root: name a part of it");
  const out = applyText(text, parsed, segs, e);
  const expected = applyValue(structuredClone(parsed), segs, e);
  const got = JSON.parse(out) as unknown;
  if (!isDeepStrictEqual(got, expected)) throw new Error("kit-edit: the edited text doesn't parse to the original with the edit made (nothing written): report the case");
  return out;
}

function applyText(text: string, parsed: unknown, segs: readonly Segment[], e: Edit): string {
  const root = parseSpans(text);
  const chain = walk(root, parsed, segs, e.path);
  const { node: c, index: k } = chain.at(-1) as { node: Node; value: unknown; index: number };
  const last = segs.at(-1) as Segment;
  if (e.op === "set") {
    if (k < 0) {
      if (!("key" in last) || c.kind !== "object") throw new Error(`kit-edit: ${e.path}: nothing there to set (a new member needs an object and a key)`);
      return insertChild(text, c, c.children.length, (indent, il) => `${JSON.stringify(last.key)}: ${il ? inline(e.value) : expanded(e.value, indent)}`);
    }
    const target = (c.children[k] as Node["children"][number]).value;
    const wasInline = !text.slice(target.start, target.end).includes("\n");
    const indent = indentAt(text, (c.children[k] as Node["children"][number]).keyStart);
    return text.slice(0, target.start) + (wasInline && target.kind !== "value" ? inline(e.value) : target.kind === "value" && (e.value === null || typeof e.value !== "object") ? JSON.stringify(e.value) : expanded(e.value, indent)) + text.slice(target.end);
  }
  if (k < 0) throw new Error(`kit-edit: ${e.path}: nothing there`);
  if (e.op === "delete") return removeChild(text, c, k);
  if (e.op === "insert") {
    // Before the element named, or at the end of the array named.
    const target = (c.children[k] as Node["children"][number]).value;
    if ("key" in last) {
      if (target.kind !== "array") throw new Error(`kit-edit: --insert ${e.path}: not an array`);
      return insertChild(text, target, target.children.length, (indent, il) => (il ? inline(e.value) : expanded(e.value, indent)));
    }
    if (c.kind !== "array") throw new Error(`kit-edit: --insert ${e.path}: not an array's element`);
    return insertChild(text, c, k, (indent, il) => (il ? inline(e.value) : expanded(e.value, indent)));
  }
  // move: the node's text as written, removed, then inserted where `to` names in the text after the removal.
  const ch = c.children[k] as Node["children"][number];
  const nodeText = text.slice(ch.value.start, ch.value.end);
  const fromIndent = indentAt(text, ch.keyStart);
  const removed = removeChild(text, c, k);
  const parsed2 = applyValue(structuredClone(parsed), segs, { op: "delete", path: e.path });
  const toSegs = parsePath(e.to);
  const chain2 = walk(parseSpans(removed), parsed2, toSegs, e.to);
  const { node: c2, index: k2 } = chain2.at(-1) as { node: Node; value: unknown; index: number };
  const toLast = toSegs.at(-1) as Segment;
  const place = (indent: string, il: boolean) => (il ? inline(JSON.parse(nodeText)) : reindent(nodeText, fromIndent, indent));
  if ("key" in toLast) {
    const target = k2 >= 0 ? (c2.children[k2] as Node["children"][number]).value : null;
    if (target?.kind === "array") return insertChild(removed, target, target.children.length, place);
    if (c2.kind !== "object" || k2 >= 0) throw new Error(`kit-edit: --move ${e.to}: an array (to append to), an array's element (to go before) or a new key of an object`);
    return insertChild(removed, c2, c2.children.length, (indent, il) => `${JSON.stringify(toLast.key)}: ${place(indent, il)}`);
  }
  if (c2.kind !== "array") throw new Error(`kit-edit: --move ${e.to}: not an array's element`);
  return insertChild(removed, c2, k2 < 0 ? c2.children.length : k2, place);
}

/** The same edit on the parsed value (the check the text edit is held to). */
function applyValue(v: unknown, segs: readonly Segment[], e: Edit): unknown {
  const parentOf = (ss: readonly Segment[], root: unknown) => {
    let x = root;
    for (const seg of ss.slice(0, -1)) {
      const i = "key" in seg ? seg.key : "index" in seg ? (seg.index < 0 ? (x as unknown[]).length + seg.index : seg.index) : (x as unknown[]).findIndex((y) => y !== null && typeof y === "object" && String((y as Record<string, unknown>)[seg.field]) === seg.value);
      x = (x as Record<string | number, unknown>)[i as string | number];
    }
    const seg = ss.at(-1) as Segment;
    const at = "key" in seg ? seg.key : "index" in seg ? (seg.index < 0 ? (x as unknown[]).length + seg.index : seg.index) : (x as unknown[]).findIndex((y) => y !== null && typeof y === "object" && String((y as Record<string, unknown>)[seg.field]) === seg.value);
    return { parent: x as Record<string | number, unknown>, at };
  };
  const { parent, at } = parentOf(segs, v);
  if (e.op === "set") parent[at as string] = e.value;
  else if (e.op === "delete") {
    if (Array.isArray(parent)) parent.splice(at as number, 1);
    else Reflect.deleteProperty(parent, at as string);
  } else if (e.op === "insert") {
    const last = segs.at(-1) as Segment;
    if ("key" in last) (parent[at as string] as unknown[]).push(e.value);
    else (parent as unknown as unknown[]).splice(at as number, 0, e.value);
  } else {
    const moved = parent[at as string];
    applyValue(v, segs, { op: "delete", path: e.path });
    const toSegs = parsePath(e.to);
    const { parent: p2, at: a2 } = parentOf(toSegs, v);
    const last = toSegs.at(-1) as Segment;
    if ("key" in last && Array.isArray(p2[a2 as string])) (p2[a2 as string] as unknown[]).push(moved);
    else if ("key" in last) p2[a2 as string] = moved;
    else (p2 as unknown as unknown[]).splice((a2 as number) < 0 ? (p2 as unknown as unknown[]).length : (a2 as number), 0, moved);
  }
  return v;
}

/** A pattern's segment: a plain one, every element (`[*]`), or every element meeting all its conditions (`[?f=v]`, in a row). */
type PatternSegment = Segment | { readonly every: true } | { readonly where: readonly { readonly field: readonly string[]; readonly value: string }[] };

/** A path pattern's segments: parsePath's, plus `[*]` and `[?field=value]` (a dotted field: `[?reading.reading=trigger]`). */
function parsePattern(path: string): PatternSegment[] {
  const out: PatternSegment[] = [];
  const re = /\[\*\]|\[\?([A-Za-z_$][\w$.]*)=([^\]]+)\]|\.([A-Za-z_$][\w$]*)|\["([^"]+)"\]|\[(-?\d+)\]|\[([A-Za-z_$][\w$]*)=([^\]]+)\]/gy;
  let m: RegExpExecArray | null;
  let at = 0;
  while (at < path.length && (re.lastIndex = at, (m = re.exec(path)))) {
    if (m[0] === "[*]") out.push({ every: true });
    else if (m[1] !== undefined) {
      const cond = { field: (m[1] as string).split("."), value: m[2] as string };
      const prev = out.at(-1);
      if (prev && "where" in prev) out[out.length - 1] = { where: [...prev.where, cond] };
      else out.push({ where: [cond] });
    } else out.push(...parsePath(m[0]));
    at = re.lastIndex;
  }
  if (at !== path.length) throw new Error(`kit-edit: can't read the path ${path} from ${path.slice(at)} (.key, [n], [field=value], [*], [?field=value])`);
  return out;
}

/** Whether a path names several nodes (`[*]` or `[?field=value]`): expandPath's, not editText's. */
export const isPattern = (path: string): boolean => /\[\*\]|\[\?/.test(path);

/**
 * Every concrete path (`.key`, `["key"]`, `[n]`) a pattern names in the parsed value, in the file's order (round 56, the
 * round-55-typhoeus-team report point 5: test 127's strict reading needed one field on the four openCombo actions
 * reading typhoeus-combo-kept, across three triggers, and kit-edit took one path a call, so a scratch regex did it).
 */
export function expandPath(parsed: unknown, path: string): string[] {
  const segs = parsePattern(path);
  const keyText = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? `.${k}` : `[${JSON.stringify(k)}]`);
  const fieldOf = (x: unknown, field: readonly string[]) => field.reduce<unknown>((y, f) => (y !== null && typeof y === "object" ? (y as Record<string, unknown>)[f] : undefined), x);
  const out: string[] = [];
  const go = (v: unknown, at: string, i: number) => {
    if (i === segs.length) return void out.push(at);
    const seg = segs[i] as PatternSegment;
    if ("every" in seg || "where" in seg) {
      if (!Array.isArray(v)) return;
      v.forEach((x, n) => {
        if ("where" in seg && !seg.where.every((c) => String(fieldOf(x, c.field)) === c.value)) return;
        go(x, `${at}[${n}]`, i + 1);
      });
      return;
    }
    if ("key" in seg) {
      if (v === null || typeof v !== "object" || Array.isArray(v)) return;
      // A missing last key is a member --set may add.
      if (!(seg.key in v) && i < segs.length - 1) return;
      return go((v as Record<string, unknown>)[seg.key], `${at}${keyText(seg.key)}`, i + 1);
    }
    if (!Array.isArray(v)) return;
    const n = "index" in seg ? (seg.index < 0 ? v.length + seg.index : seg.index) : v.findIndex((x) => x !== null && typeof x === "object" && String((x as Record<string, unknown>)[seg.field]) === seg.value);
    if (n < 0 || n >= v.length) return;
    go(v[n], `${at}[${n}]`, i + 1);
  };
  go(parsed, "", 0);
  return out;
}

/**
 * `edit` on every node its path names (a pattern: expandPath; a plain path: that one node), the last first so an
 * insertion or deletion leaves the earlier paths where they were; refuses a pattern that names nothing, and a move of
 * several nodes. Returns the edited text and the concrete paths edited.
 */
export function editAll(text: string, e: Edit): { readonly text: string; readonly paths: readonly string[] } {
  if (!isPattern(e.path)) return { text: editText(text, e), paths: [e.path] };
  const paths = expandPath(JSON.parse(text) as unknown, e.path);
  if (!paths.length) throw new Error(`kit-edit: ${e.path} names nothing (nothing written)`);
  if (e.op === "move" && paths.length > 1) throw new Error(`kit-edit: --move takes one node; ${e.path} names ${paths.length}`);
  let out = text;
  for (const p of [...paths].reverse()) out = editText(out, { ...e, path: p } as Edit);
  return { text: out, paths };
}

/** A unified diff of one file's two texts, under `path` (git diff --no-index; empty where they're the same). */
export function textDiff(path: string, was: string, now: string): string {
  if (was === now) return "";
  const dir = mkdtempSync(join(tmpdir(), "efsim-kit-edit-"));
  try {
    writeFileSync(join(dir, "a"), was);
    writeFileSync(join(dir, "b"), now);
    const r = spawnSync("git", ["diff", "--no-index", "--no-color", "--no-ext-diff", "--", join(dir, "a"), join(dir, "b")], { cwd: dir, encoding: "utf8", maxBuffer: 256 << 20 });
    if (r.status !== 1) throw new Error(`git diff --no-index for ${path}: ${r.stderr.trim() || `exit ${r.status}`}`);
    return `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n${r.stdout.slice(r.stdout.search(/^@@ /m))}`;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * One kit-edit command line's words (`<file.json> <path> --set <json>` and the rest) as an Edit on that file; the value
 * after --set or --insert is every word after it joined (a JSON with spaces needs no quoting inside the spec).
 */
export function parseEditSpec(spec: string): { readonly file: string; readonly edit: Edit } {
  const words = spec.trim().split(/\s+/);
  const [file, path, op, ...rest] = words;
  const usage = `kit-edit spec ${JSON.stringify(spec)}: <file.json> <path> (--set <json> | --delete | --insert <json> | --move <to-path>)`;
  if (!file || !path || !op) throw new Error(usage);
  const value = rest.join(" ");
  if (op === "--set" && value) return { file, edit: { op: "set", path, value: JSON.parse(value) as unknown } };
  if (op === "--insert" && value) return { file, edit: { op: "insert", path, value: JSON.parse(value) as unknown } };
  if (op === "--delete" && !value) return { file, edit: { op: "delete", path } };
  if (op === "--move" && rest.length === 1) return { file, edit: { op: "move", path, to: value } };
  throw new Error(usage);
}

/** The changed lines of two texts (- old, + new), the common head and tail left out. */
export function changedLines(a: string, b: string): string[] {
  const [x, y] = [a.split("\n"), b.split("\n")];
  let head = 0;
  while (head < x.length && head < y.length && x[head] === y[head]) head++;
  let tail = 0;
  while (tail < x.length - head && tail < y.length - head && x[x.length - 1 - tail] === y[y.length - 1 - tail]) tail++;
  return [`@@ line ${head + 1}`, ...x.slice(head, x.length - tail).map((l) => `- ${l}`), ...y.slice(head, y.length - tail).map((l) => `+ ${l}`)];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (printHelp(argv, import.meta.url)) process.exit(0);
  try {
    const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { set: { type: "string" }, delete: { type: "boolean", default: false }, insert: { type: "string" }, move: { type: "string" }, "dry-run": { type: "boolean", default: false } } });
    const [file, path] = positionals;
    if (!file || !path) throw new Error("usage: node scripts/kit-edit.ts <file.json> <path> (--set <json> | --delete | --insert <json> | --move <to-path>) [--dry-run]");
    const ops = [values.set !== undefined, values.delete, values.insert !== undefined, values.move !== undefined].filter(Boolean).length;
    if (ops !== 1) throw new Error("kit-edit: one of --set, --delete, --insert, --move");
    const e: Edit = values.set !== undefined ? { op: "set", path, value: JSON.parse(values.set) } : values.delete ? { op: "delete", path } : values.insert !== undefined ? { op: "insert", path, value: JSON.parse(values.insert) } : { op: "move", path, to: values.move as string };
    const text = readFileSync(file, "utf8");
    const { text: out, paths } = editAll(text, e);
    if (isPattern(path)) process.stdout.write(`kit-edit: ${path} names ${paths.length} node(s): ${paths.join(", ")}\n`);
    process.stdout.write(isPattern(path) ? textDiff(file, text, out) : `${changedLines(text, out).join("\n")}\n`);
    if (!values["dry-run"]) writeFileSync(file, out);
    process.stdout.write(values["dry-run"] ? "kit-edit: --dry-run, nothing written\n" : `kit-edit: ${file} written\n`);
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  }
}
