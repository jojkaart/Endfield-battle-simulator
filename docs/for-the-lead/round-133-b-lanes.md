# For the lead: round-133-b-lanes

`with-lock --kind single` now picks the lane that starts a one-thread job of a
few minutes sooner, and `--what-if` plays that rule.

```
@@@ CLAUDE.md
<<<<<<<
  <min>`, else its recorded runs) runs as a short job in the side lane,
  beside a long job (round 62); `--workers <n>` for a job of n threads, n of those
  slots, so single jobs run beside it, and one expected under 10 min goes in
  the side lane too (round 72; a plain job says so; `--history 72 --what-if` plays the
  history's arrivals under the lane rule, lockqueue.ts replayArrivals); a holder past its estimate shows
=======
  <min>`, else its recorded runs) goes in the lane that starts it sooner,
  the side lane beside a long job or the main one beside other single jobs
  (lockqueue.ts soonerLane, round 133: declare its real minutes); `--workers <n>` for a job of n threads, n of those
  slots, so single jobs run beside it, and one expected under 10 min goes in
  the side lane (round 72; a plain job says so; `--history 72 --what-if` plays the
  history's arrivals under the lane rule, lockqueue.ts replayArrivals); a holder past its estimate shows
>>>>>>>
```
