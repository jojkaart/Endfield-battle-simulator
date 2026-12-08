# For the lead: round-62-c

Agent C of round 62 (the log views and kit checks) added view options
CLAUDE.md's views paragraph should name. Each block below adds a few
words beside the view's existing mention.

The random-kit paragraph: a choose's "log decides / rolls" line
(choices.ts chooseDecisions, the round-61-liino report point 1).

```
@@@ CLAUDE.md
<<<<<<<
replay's rolls: where the log decides them they come from it (choices.ts,
`loggedChoices`), otherwise check a surprising loss at another replay seed
before dropping it;
=======
replay's rolls: where the log decides them they come from it (choices.ts,
`loggedChoices`; `efsim kit <op> --chooses`: each choose decided by the
log's `cast` or `tick`, or `rolls`, choices.ts chooseDecisions, and `npm
run lint:changed` prints a changed kit's rolling ones), otherwise check a
surprising loss at another replay seed before dropping it;
>>>>>>>
```

`clock --kit-buff --by-damage`: the holder's cast at each bracket (the
round-61-arcane report point 4).

```
@@@ CLAUDE.md
<<<<<<<
holder's damage, against the replay's; `--verbose` each hit;
=======
holder's damage, against the replay's, each bracket's hit named by its
cast or trigger, damageclock.ts castOfHit; `--verbose` each hit;
>>>>>>>
```

`totals --all --by event --match` (the round-61-arcane report point 1).

```
@@@ CLAUDE.md
<<<<<<<
`totals --all --side log|replay` (what is still one-sided), `efsim
=======
`totals --all --side log|replay` (what is still one-sided), `totals
--all --operator <op> --by event [--match <regex>=<label>]` (an
operator's matched, replay-only and log-only hits by logged event or a
class of her kit's keys, summed over the fights from the cache;
onesided.ts oneSidedByEvent; `--json` a row each), `efsim
>>>>>>>
```

`hits --layers`: the kit's own layer count (the round-61-liino report
point 2).

```
@@@ CLAUDE.md
<<<<<<<
consuming cast; "listing n": read from the listing), `statuses <fixture>
=======
consuming cast; "listing n": read from the listing, "kit k": the
replay's kit windows of the buff at the hit, hitexport.ts
withKitLayers), `statuses <fixture>
>>>>>>>
```

`followups --json` (the round-61-arcane report point 2).

```
@@@ CLAUDE.md
<<<<<<<
<fixture…|--all> --operator <op>` (a kit trigger's own landings against
the events that fired them; a watched trigger's refusals,
=======
<fixture…|--all> --operator <op>` (a kit trigger's own landings against
the events that fired them; `--json` a record each, paired, replay-only
or log-only, followupsview.ts FollowUpRecord; a watched trigger's refusals,
>>>>>>>
```

The window opener's event: `replay --windows`, `gates` (its "windows by
opening event" line, `--windows-in-cooldown`) and `decisions`' OPENER
lines now print it (the backlog-after-round-60 point 4).

```
@@@ CLAUDE.md
<<<<<<<
operator, forced; on its WindowEvent too; windowhistory.ts openerWords;
STATE_KEY leaves it out);
=======
operator, forced; on its WindowEvent too; windowhistory.ts openerWords;
STATE_KEY leaves it out; printed as "event: …" by `replay --windows`,
`gates` (per operator "windows by opening event", `--windows-in-cooldown`)
and `decisions`' OPENER lines);
>>>>>>>
```
