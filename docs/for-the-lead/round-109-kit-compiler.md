# For the lead: round-109-kit-compiler

"Code layout", the packages/lean point: the command that compares two
commits' kit compilers, and when to run it.

```
@@@ CLAUDE.md
<<<<<<<
scripts/lean.ts match|builds|census|speed|build|lint`; `npm run lint`
=======
scripts/lean.ts match|builds|census|models|speed|build|lint` (a change of
  the kit compiler that is to change nothing: `models --against <base>`,
  every model, name and refusal the same text, about a minute; round 109); `npm run lint`
>>>>>>>
```
