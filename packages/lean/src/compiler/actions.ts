// What the functions have in common that compile a trigger's actions, one for each kind (triggers.ts lists them).
import type { TriggerAction } from "@efsim/engine";
import type { Applications } from "./applies.ts";
import type { Buffs } from "./buffs.ts";
import type { Expressions } from "./expressions.ts";
import type { Giver, Hits } from "./hits.ts";
import type { Skills } from "./skills.ts";
import type { Team } from "./team.ts";

/** The parts of the compiled fight an action can name. */
export interface Parts {
  readonly team: Team;
  readonly expressions: Expressions;
  readonly applications: Applications;
  readonly buffs: Buffs;
  readonly hits: Hits;
  readonly skills: Skills;
}

export type Without<T, Fields extends string> = T extends unknown ? Omit<T, Fields> : never;
/** What an action is besides when it acts. */
export type Action = Without<TriggerAction, "if" | "off">;
export type ActionOf<Kind extends TriggerAction["kind"]> = Extract<Action, { readonly kind: Kind }>;

/** The deed (model/effects.rs) an action of a kind is; null: nothing in a simulated fight. */
export type Compile<Kind extends TriggerAction["kind"]> = (parts: Parts, action: ActionOf<Kind>, reader: Giver) => object | string | null;
