# ADR 0008: Riot League of Legends lore content packs

Status: Proposed | Date: 2026-11-30

Supersedes, once accepted: the [original-content policy](../content-policy.md)
gate that blocks Riot IP, and the original-content clause of
[ADR 0001](0001-scope-and-platform.md). The engine, game rules, identity and
disclosure decisions do not change. Requires the repository owner's
acceptance and an adversarial review record before implementation (IP
change, per the [ADR index](README.md)).

## Context

The product idea started as a daily Runeterra case game
([historical description](../DailyRuneterraCase_Description.md)). S1 built it
with original fiction instead. Its content policy cites Riot's developer
General Policies and blocks a Riot pack unless authorization for this
specific use is recorded. The policy states that a disclaimer, registration,
private deployment or non-commercial use does not satisfy that gate.

On 2026-11-30 the repository owner asked to use League of Legends lore,
following the example of LoLdle (loldle.net). LoLdle displays: "LoLdle was
created under Riot Games' Legal Jibber Jabber policy using assets owned by
Riot Games. Riot Games does not endorse or sponsor this project." No public
record shows that LoLdle holds a written license from Riot. LoLdle also shows
ads, links to a Ko-fi donation page and publishes store apps.

Riot's [Legal Jibber Jabber](https://www.riotgames.com/en/legal) policy (last
updated August 2018, read 2026-11-30) states:

- Free fan projects get a "personal, non-exclusive, non-sublicenseable,
  non-transferable, revocable, limited license", "strictly for noncommercial
  … community use."
- Section 3: **"No unauthorized games or apps."** "We prohibit the use of our
  IP in games and apps."
- "We reserve the right to deny anyone the use of our IP at any time, for any
  reason or no reason". If denied, "you must stop developing, publishing, or
  distributing your Project immediately."
- Commercial projects are barred, "including any Project that crowdsources
  any portion of its funding". Passive "appropriate advertisements" are an
  exception.
- "You may not register domain names, social media accounts, or similar
  stuff" "that uses Riot Games or any of our trademarks, trade names,
  character names, etc."
- Shared projects must "conspicuously include" the notice: "[Title] was
  created under Riot Games' "Legal Jibber Jabber" policy using assets owned
  by Riot Games. Riot Games does not endorse or sponsor this project."
- Section 7 grants Riot a royalty-free, irrevocable, worldwide license to
  "use, copy, modify, distribute, and make derivative works of your Project".

Riot's [developer General Policies](https://developer.riotgames.com/policies/general)
(last updated 2025-05-29) also say: "Do not create or develop games utilizing
Riot's Intellectual Property (IP)".

**Finding:** Loremaster is a game. Both Riot texts prohibit Riot IP in games.
The notice and non-commercial use do not lift that prohibition. A LoLdle-style
pack would therefore rest on Riot not enforcing its policy, not on
permission. LoLdle's continued operation is evidence of tolerance, not of
authorization, and Riot can withdraw tolerance at any time.

## Decision

1. **Ask first.** Before any Riot pack is published, the owner sends Riot a
   written request for permission for this specific project. The request and
   any reply are recorded (sanitized) in `docs/legal/riot-request.md`. A
   written license supersedes the risk acceptance in point 2 and its terms
   override this ADR.
2. **Risk acceptance while unlicensed.** Without a written license, the owner
   accepts that the project uses Riot IP against Riot's stated policy, that
   Riot may demand removal at any time, and that removal is immediate and
   total. This acceptance is the owner's alone. It is recorded with a date
   in the review record, and it is renewed whenever the policy text changes.
3. **Strictly non-commercial.** No ads, donations, sponsorships, paywalls,
   crowdfunding, paid tiers or store apps. This is stricter than Riot's
   advertising exception, to keep the project as far as possible from
   commercial use. The portfolio may describe the engineering; it does not
   sell the content.
4. **Names and branding.** No Riot logos, splash art, icons, audio, video or
   other Riot media. No Riot trademark, trade name, champion name or region
   name in any domain, repository name, social account, package name or
   search keyword. The product name stays "Loremaster".
5. **Notice.** Every page that shows Riot content displays, in the footer and
   on the about page, the notice: "Loremaster was created under Riot Games'
   "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games
   does not endorse or sponsor this project."
6. **Text authorship.** Briefings, evidence and explanations are newly
   written in the project's own words from facts in the lore. No text is
   copied from Riot sites or from wikis. Fandom wiki text is CC BY-SA and
   copying it would add attribution and share-alike duties, so it is used
   only as a fact reference. Riot quotes in packs are limited to short
   in-game lines, at most one per case, and are marked as quotes.
7. **Repository separation.** Riot packs never enter this public repository,
   its CI, its build contexts or its images. They live in a private source
   outside the repository and are imported by the existing operator-only
   import command. Tests, fixtures, screenshots and demos keep using the
   original Aster Quay pack. The existing allowlist and web-disclosure checks
   stay in force.
8. **Takedown.** A takedown must remove Riot content from public view within
   24 hours of a request from Riot, without editing published revisions.
   This needs a new withdrawal mechanism (point 9). Until it exists, a
   takedown means stopping the public service.
9. **Withdrawal mechanism (follow-up ADR).** Published revisions are
   immutable (ADR 0002), so hiding them needs a forward migration that adds
   a withdrawn state, and API behavior for withdrawn slots. That changes
   integrity rules. It needs its own ADR and adversarial review before a
   Riot pack reaches a public deployment.

## Invariants

- ADRs 0002, 0003 and 0005 apply unchanged: immutable daily slots,
  synchronous transactions, disclosure rules and the server-only cache
  boundary. Riot packs pass the same schema, provenance and import gates.
- Pack provenance records the Riot source facts used, the author and the
  authoring date. Unknown provenance still blocks import.
- No Riot content in Git, CI artifacts, images, logs or the monitoring
  stack. Logs never contain answers or narrative, as before.

## Alternatives considered

- **Keep original fiction only** (status quo): no IP risk, and the engine and
  portfolio value are the same. This remains the reviewer's recommended
  default if the owner does not accept the risk in point 2.
- **Original world in a similar style:** write a new fantasy setting with
  regions and factions inspired by the genre, but with no Riot names. It is
  safe and keeps the daily-case feel.
- **Wait for a written license:** compliant, but Riot may not answer.
- **Use the Riot API:** the developer policies forbid games using Riot IP
  even with a key, and API data does not cover lore narratives.

## Consequences and rollback

- The public portfolio then depends on a project that Riot can order offline
  at any time. Reviewers and employers may weigh that against the project's
  "reliable delivery" goal.
- Riot gains a license to the project under Section 7 of its policy.
- Content work grows: each case needs fact checking against the lore and
  original text.
- Rollback: stop publishing Riot packs, withdraw published ones once point 9
  exists, and return to original packs. Engine code does not change in
  either direction.

## Open questions for review

- Is the owner willing to accept the point 2 risk for a public portfolio
  project, or should Riot packs stay private until a written license
  exists?
- Should the first step be the "original world in a similar style"
  alternative, with Riot packs only after Riot replies?
- Which contact channel should the permission request use, and how long do
  we wait for an answer before deciding?
