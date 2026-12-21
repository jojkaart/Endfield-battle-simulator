# Network allowlist

The cloud environment only reaches hosts on its allowlist, which the owner
edits in the environment settings. This file records what is on it, what
each host is for, and whether it has turned out to be useful, so the list
can be kept short. Update it whenever a host is added, removed, or found
useful or useless.

GitHub (and the package registries) are always reachable and not listed.

**How to test a host:** `curl -s -o /dev/null -w '%{http_code}' https://HOST/`.
A `000` with a `403` for that host under `recentRelayFailures` in
`curl -sS "$HTTPS_PROXY/__agentproxy/status"` means the host is not allowed;
a `502` there means it is allowed but the site did not answer. A `403` from
the site itself (e.g. `server: cloudflare`) means it is allowed but blocks
automated requests.

**User agent:** use a descriptive one, e.g.
`EndfieldBattleSimulator-research/0.1` (every zmdlogs.com request of the
tools sends packages/logs zmdlogs.ts `ZMDLOGS_USER_AGENT`, that one with the
repository's URL; round 27). Node's own `fetch` uses the session's proxy only
with `NODE_USE_ENV_PROXY=1` in the environment. On endfield.wiki.gg, `Mozilla/5.0`
is blocked outright and a full browser string gets a challenge page.
Site terms that limit automated use are summarised in
[data-sources.md](data-sources.md#licences-and-terms-in-short); keep to
occasional, targeted requests.

## On the allowlist

Status: **useful** (used for real findings), **untested** (reachable, not yet
used), **blocked by site** (allowed, but the site rejects our requests),
**not useful** (candidate for removal).

| Host | Purpose | Reachable | Status |
|---|---|---|---|
| endfield.wiki.gg | Talos Wiki: formula pages, data | `api.php` only, with a descriptive user agent | useful (licence read; robots.txt disallows `/api.php`; owner allows lookups as needed, no scripted mass downloads) |
| endfieldhub.org | Database, `/webmcp/*.json`, blog build guides | yes | useful, limited: light spot checks only (no skill values in JSON; derived from other sites); per-team gear builds from its guides (2026-11-15: a few pages read by hand for the Typhoeus team's gear candidates, then for Ink Melt's and the owner's team: the character pages `/characters/<name>`, `/database/gear-sets`, the Si teams post) |
| zmdlogs.com | Published battle logs (API) | yes; a profile list or a detail sometimes answers 502 / 504 after 30–60 s (2026-12-01: 3 of 36 profile lists, each fine on a retry) | **most useful**: per-hit ground truth (2026-12-01, the 1.7 refresh: 37 lists, 46 exports, 30 details, 3.5 s apart; `zmdlogs import` fetched each of the 25 imports' export once more) |
| www.end-axis.com | Endaxis simulator site (bare `end-axis.com` not allowed) | yes | not useful (same data as `reference/Endaxis`; no API) |
| wiki.biligame.com | CN wiki | yes, but returns Tencent EdgeOne "567 Restricted Access" after a few requests; title search disabled | blocked by site (licence read before the block) |
| note.com | Rounding article (note.com/at67275) | yes; `/api/v3/notes/{id}` returns the full article | useful |
| arknightsendfield.gg | "Datafield runs": in-game damage totals | yes | useful (run figures confirmed) |
| datafield.cc, api.datafield.cc | Recommended builds, computed team results (the site the owner follows for gear) | yes (added by the owner 2026-12-21); a script-built page over the `api.datafield.cc/v1/…` JSON; robots.txt allows all | useful: builds; its team results (474 teams, 56 with Si) end before Mimino |
| www.gamekee.com | CN wiki, damage formula (article updated 2026-04-12) | pages are a JS shell; JSON API `/v1/content/detail/{id}` with header `game-alias: zmd` works | useful |
| end.canmoe.com | Datamine-style IDs and level tables (CEP planner, AGPL) | yes | not useful (display strings only, no Si) |
| www.endfieldsimulations.dev | Zero Sanity live site (source is in `reference/`) | yes | not useful (devlog older than the repo; use the repo) |
| endfield.huijiwiki.com | CN wiki, damage formula | no: Cloudflare 403, also on `api.php` | blocked by site |
| www.icy-veins.com | Guides, skill values | no: Cloudflare 403 | blocked by site |
| ngabbs.com | CN forum, community testing | no: site 403 | blocked by site |
| endfield.gryphline.com | Official site: news, notices | yes (found reachable 2026-10-18; not added deliberately?) | useful (security notice on unofficial tools read) |

If the "blocked by site" hosts stay unreachable, remove them.

**Removal candidates (2026-10-18):** www.end-axis.com, end.canmoe.com,
www.endfieldsimulations.dev (not useful); endfield.huijiwiki.com,
www.icy-veins.com, ngabbs.com (blocked by site). wiki.biligame.com is
borderline (blocked after a few requests, behind on 1.6).

## Candidates (not added)

Only needed to read the terms still unverified in
[data-sources.md](data-sources.md#licences-and-terms-in-short):
wiki.gg (wiki.gg network ToS), terms.help-note.com (note.com terms),
yhxy.biligame.com (Bilibili user agreement), www.gryphline.com /
user.gryphline.com (publisher terms and fan-content policy).

For reading the owner's account data ([player-data.md](player-data.md)):
`enka.network` (showcased builds, no login). The SKPORT API hosts
(`zonai.skport.com`, `as.gryphline.com`, `web-api.skport.com`) are **not**
recommended.

## Not added, and why

| Host | Reason |
|---|---|
| end.wiki, www.end.wiki | Domain does not resolve in DNS (2026-10-18). Tried both; removed. |
| endfield.gg, talos2codex.com, arknightsendfield.wiki, qieyou.com, Dexerto | Stale, borrowed from mainline Arknights, or contradict other sources. |
| efsim.app | Closed source, no published numbers. |
| endfieldhub.com, endfield.pages.dev | Refused by the proxy (2026-11-15); endfieldhub.org has the build and team guides. |
