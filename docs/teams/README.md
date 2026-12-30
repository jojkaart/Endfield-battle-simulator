# Team pages

One page per team: what to press and when, the gear, the numbers, who
contributes what and whom to control. All against Rhodagn Lv90 over 300 s.

Combos fire in the order they lit up, whichever one a list names first (the
simulator plays them so): the place of a combo line in a list says only which
other presses go before it. One that a list lets wait holds up the later ones.

Every number assumes each attack is dodged. Going down for two seconds once
a minute costs a team about 2% of its DPS, Ink Melt 3 to 4%: it plays
through Laevatain, whose long sequences a hit breaks off
([why](../design/failed-dodge.md)).

**What a gap means.** Between two lists for one team it is what it says, however
small. Between two teams, or two operators in a slot, each side has the best list a
search found, and another search might have found a better one: there a gap
means something from about 5% for a casual player and 10% with fast reactions
([why](../design/rules.md#how-much-of-it-is-luck-round-141)).

**Which team for which damage type:** [the best for Physical, Cryo, Nature, Electric and Heat](by-damage-type.md) (2026-12-30).

| Team | What to play |
|---|---|
| [Si, Gilberta, Rossi, Akekuri](si-mimino-rossi-akekuri.md) (on Mimino's page) | [the rotation](si-mimino-rossi-akekuri.md#with-gilberta), with fast reactions [six plain rules](si-mimino-rossi-akekuri.md#the-plain-one-six-rules); [a better one is found](si-mimino-rossi-akekuri.md#if-you-react-fast-beside-gilberta) |
| [Si, Mimino, Rossi, Akekuri](si-mimino-rossi-akekuri.md) | [the rotation](si-mimino-rossi-akekuri.md#with-mimino), [with fast reactions](si-mimino-rossi-akekuri.md#if-you-react-fast-beside-mimino) |
| [Typhoeus, Arcane, Liino, Kay](typhoeus-arcane-liino-kay.md) | [for a casual player](typhoeus-arcane-liino-kay.md#for-a-casual-player), [with fast reactions](typhoeus-arcane-liino-kay.md#with-fast-reactions); [who fits the slots](typhoeus-arcane-liino-kay.md#who-fits-the-slots-2026-12-27) |
| [Typhoeus, Arcane, Liino, Perlica](typhoeus-arcane-liino-perlica.md) | [for a casual player](typhoeus-arcane-liino-perlica.md#for-a-casual-player), [with fast reactions](typhoeus-arcane-liino-perlica.md#with-fast-reactions); [who fits the slots](typhoeus-arcane-liino-perlica.md#who-fits-the-other-slots-2026-12-27) |
| [Estella, Si, Akekuri, Arcane](estella-si-akekuri-arcane.md) | [the rotation](estella-si-akekuri-arcane.md#what-to-play), [with fast reactions](estella-si-akekuri-arcane.md#if-you-react-fast); [control Si](estella-si-akekuri-arcane.md#who-to-control), and [with Rossi it deals far more](estella-si-akekuri-arcane.md#the-better-teams-and-which-one-to-play) |
| [A good team for Estella](estella.md): three teams that press her own skills | [with Rossi and Akekuri](estella.md#the-strongest-with-rossi-and-akekuri), [with Arcane and Kay](estella.md#in-between-with-arcane-and-kay), [with the Endministrator](estella.md#the-most-of-estella-with-the-endministrator) |
| [Last Rite, Si, Arcane, Liino](lastrite-si-arcane-liino.md) | [the rotation](lastrite-si-arcane-liino.md#what-to-play), [with fast reactions](lastrite-si-arcane-liino.md#if-you-react-fast); [who fits Liino's slot](lastrite-si-arcane-liino.md#who-fits-liinos-slot) |
| [Ink Melt: Laevatain, Si, Wulfgard, Ardelia](ink-melt.md) | [the rotation](ink-melt.md#what-to-play), [who could replace Wulfgard](ink-melt.md#is-wulfgard-replaceable-2026-12-25) |

A number on a page with a comment behind it in the source is written by
`node scripts/team-pages.ts` from the lists in the `.forms` file beside
the page, never by hand; the words are ours. After a fill, read each line
the script prints: does the sentence still say what its number says? Then
the bold in the tables and the order of their rows
([more](../design/rules.md#the-team-pages-numbers-round-130)).

Replaced: [Si, Mimino, Rossi, the Endministrator](si-mimino-rossi-endmin.md),
the Si team before Akekuri.
