---
description: Build trophy lists for the next Nintendo exclusives in the queue, one at a time
argument-hint: [count] [alta|média|baixa] [--auto]
allowed-tools: Read, Write, Edit, Bash, WebSearch, WebFetch, Task, Glob, Grep
---

Work through the queue of Nintendo exclusives without a list: **$ARGUMENTS**

Arguments, all optional: how many games (default 1), one priority only, and `--auto`.

## Before the first game

1. Run `git status --short` and `git branch --show-current`. If tracked files have changes, stop and tell the user.
2. If already on a `pantheon/queue-*` branch, stay on it: it is a batch in progress, and its catalogue knows what is done. On `main`, create `pantheon/queue-<AAAA-MM-DD>`. On any other branch, ask the user, since another session may be using it.

## For each game, strictly one after the other

1. Run `node scripts/next-game.mjs [priority]`. It prints how many remain and the next game with its platform. Do not pick by hand or reorder. Nothing left → finish.
2. **Twin version**: if `games/` already has the paired version (Pokémon Sword for Shield), skip the game with that reason. The user decides later what to do with it.
3. Run the `pantheon` skill in full for that title and platform: the three `pantheon-scout` agents in parallel, then design, `validate.mjs`, a cold `pantheon-auditor`, the revision loop, `render.mjs`, the catalogue row and the commit. Save it in `games/<slug>_trophies/`, like the existing lists. The platform is already known, so do not ask.
4. **Checkpoint**: without `--auto`, stop for the user's confirmation as usual. With `--auto`, do not ask; use these defaults and record in `game.notes` that they were defaults:
   - Design for solo, offline play. Online or local multiplayer only where the game has nothing else.
   - Build only on what the scouts confirmed. Leave out facts with `low` confidence or in conflict.
   - Large repetitive post-game content and paid DLC go in separate `dlc` blocks, outside the base Platinum.
5. Commit only that game's folder and its catalogue row. Never `git add` everything.

## Skipping a game

Add a row to `games/fila_pulados.md` (exact catalogue name, reason in Portuguese), commit only that file as `pantheon(queue): skip <name>`, and go on to the next. A skip counts towards the number of games requested. Skip when:

- it can no longer be played (servers closed, delisted online-only game);
- it has no structure to build a verifiable list on;
- it turns out to be on a non-Nintendo platform: also set `exclusivo nintendo (bool)` to `false` in the catalogue, in the same commit;
- with `--auto`, the list is still not approved after the second revision round. Leave its folder uncommitted for the user to look at. Never mark an unapproved list as `approved`.

If research tools fail for a reason unrelated to the game (usage limit, no network), stop instead of skipping.

## At the end

Report in Portuguese, one line per game: trophies, mode, audit verdict and confidence, or why it was skipped. List the defaults and doubtful facts worth a look, and how many games remain. Do not push or open a PR unless asked.
