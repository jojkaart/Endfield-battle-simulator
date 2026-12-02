// A kit file's schema errors as a reader needs them (round 31, the round-32-control-end report point 2): Ajv's `oneOf`
// over the trigger actions, the predicates and the values reports every branch's failure, so one field an action may
// not carry (a `note`) read as ~60 errors over 3,500 characters, none naming the field. Here a `oneOf`'s failure is
// reduced to the branch the value meant (no wrong `kind` const, no wrong type, the fewest required keys missing),
// and each error says where (`triggers[5].do[2]`, with the object's `kind`) and what (`property \`note\` isn't allowed
// here`). Where no branch stands out, one line says which forms were expected.

/** The fields of an Ajv error this reads (ajv's ErrorObject). */
export interface SchemaError {
  readonly instancePath: string;
  readonly schemaPath: string;
  readonly keyword: string;
  readonly params: Readonly<Record<string, unknown>>;
  readonly message?: string | undefined;
}

/** `/triggers/5/do/2` as `triggers[5].do[2]` (the file's root: `the file`). */
export function instanceWords(path: string): string {
  if (!path) return "the file";
  return path
    .split("/")
    .slice(1)
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce((out, p) => (/^\d+$/.test(p) ? `${out}[${p}]` : out ? `${out}.${p}` : p), "");
}

/** The value at an instance path of `raw`, or undefined. */
function valueAt(raw: unknown, path: string): unknown {
  let v = raw;
  for (const p of path.split("/").slice(1)) {
    if (v === null || typeof v !== "object") return undefined;
    v = (v as Record<string, unknown>)[p.replace(/~1/g, "/").replace(/~0/g, "~")];
  }
  return v;
}

const within = (e: SchemaError, at: string) => e.instancePath === at || e.instancePath.startsWith(`${at}/`);

/** How badly a oneOf branch's errors say the value wasn't meant for it: a wrong `kind` const, then a wrong type, then missing keys. */
function mismatch(errs: readonly SchemaError[], at: string): [number, number, number] {
  const kind = errs.filter((e) => e.keyword === "const" && e.instancePath === `${at}/kind`).length;
  const type = errs.filter((e) => e.keyword === "type" && e.instancePath === at).length;
  const required = errs.filter((e) => e.keyword === "required" && e.instancePath === at).length;
  return [kind, type, required];
}

/** The errors with each `oneOf` failure reduced to its meant branch's errors, or to one summary error where none stands out. */
export function reducedSchemaErrors(errors: readonly SchemaError[]): SchemaError[] {
  let es = [...errors];
  const oneOfs = es.filter((e) => e.keyword === "oneOf").sort((a, b) => b.instancePath.length - a.instancePath.length);
  for (const o of oneOfs) {
    if (!es.includes(o)) continue;
    const prefix = `${o.schemaPath}/`;
    const inside = es.filter((e) => e.schemaPath.startsWith(prefix) && within(e, o.instancePath));
    if (!inside.length) continue;
    const branches = new Map<string, SchemaError[]>();
    for (const e of inside) {
      const b = e.schemaPath.slice(prefix.length).split("/")[0] as string;
      branches.set(b, [...(branches.get(b) ?? []), e]);
    }
    const scored = [...branches].map(([b, errs]) => ({ b, errs, m: mismatch(errs, o.instancePath) }));
    const cmp = (x: [number, number, number], y: [number, number, number]) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
    const best = scored.reduce((a, x) => (cmp(x.m, a) < 0 ? x.m : a), scored[0]?.m as [number, number, number]);
    const meant = scored.filter((x) => cmp(x.m, best) === 0);
    let kept: SchemaError[];
    if (meant.length === 1 && best[0] === 0 && best[1] === 0) kept = (meant[0] as { errs: SchemaError[] }).errs;
    else {
      // No branch stands out: one line with the forms expected (the kinds, else the keys one of the forms needs).
      const kinds = [...new Set(inside.filter((e) => e.keyword === "const" && e.instancePath === `${o.instancePath}/kind`).map((e) => String(e.params["allowedValue"])))];
      const keys = [...new Set(inside.filter((e) => e.keyword === "required" && e.instancePath === o.instancePath).map((e) => String(e.params["missingProperty"])))];
      const message = kinds.length ? `\`kind\` must be one of ${kinds.join(", ")}` : keys.length ? `matches none of its ${branches.size} forms: each needs one of the keys ${keys.join(", ")}` : `matches none of its ${branches.size} forms`;
      kept = [{ instancePath: o.instancePath, schemaPath: o.schemaPath, keyword: "oneOf-summary", params: {}, message }];
    }
    es = [...es.filter((e) => e !== o && !inside.includes(e)), ...kept];
  }
  return es;
}

/** One error in words: where (with the object's kind), what. */
function errorWords(e: SchemaError, raw: unknown): string {
  const obj = valueAt(raw, e.instancePath);
  const kind = obj !== null && typeof obj === "object" && typeof (obj as Record<string, unknown>)["kind"] === "string" ? ` (kind ${(obj as Record<string, unknown>)["kind"] as string})` : "";
  const p = e.params;
  const what =
    e.keyword === "additionalProperties" ? `property \`${String(p["additionalProperty"])}\` isn't allowed here`
    : e.keyword === "required" ? `needs \`${String(p["missingProperty"])}\``
    : e.keyword === "const" ? `must be ${JSON.stringify(p["allowedValue"])}`
    : e.keyword === "enum" ? `must be one of ${(p["allowedValues"] as unknown[] | undefined)?.map((x) => JSON.stringify(x)).join(", ") ?? "the listed values"}`
    : (e.message ?? e.keyword);
  return `${instanceWords(e.instancePath)}${kind}: ${what}`;
}

/** A kit file's schema errors, reduced (reducedSchemaErrors) and in words, one per distinct line, joined by "; ". */
export function schemaErrorText(errors: readonly SchemaError[] | null | undefined, raw: unknown): string {
  if (!errors?.length) return "fails the schema";
  return [...new Set(reducedSchemaErrors(errors).map((e) => errorWords(e, raw)))].join("; ");
}
