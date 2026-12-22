// What a number the compiler worked out was made of. The core gets the number alone; the parts stay in Node, for a report
// that says where damage comes from.

/** A number with its name, or a sum or product of such. */
export type Part =
  | { readonly what: string; readonly amount: number }
  | { readonly sum: readonly Part[] }
  | { readonly product: readonly Part[] };

export function part(what: string, amount: number): Part {
  return { what, amount };
}

/** The number the parts make: what the core gets is always this, so the two can't differ. */
export function amountOf(of: Part): number {
  if ("sum" in of) return of.sum.reduce((sum, x) => sum + amountOf(x), 0);
  if ("product" in of) return of.product.reduce((product, x) => product * amountOf(x), 1);
  return of.amount;
}

/** The parts of a hit's numbers; what the fight still changes of one is multiplied with it there. */
export interface FoldedHit {
  readonly strength: Part;
  readonly energy: Part;
  readonly stagger: Part;
}
