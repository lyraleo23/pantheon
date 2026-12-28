---
description: Build trophy lists for the next Nintendo exclusives in the queue, one at a time
argument-hint: [count] [alta|média|baixa] [--auto]
allowed-tools: Read, Write, Edit, Bash, WebSearch, WebFetch, Task, Glob, Grep
---

Work through the queue of Nintendo exclusives without a list: **$ARGUMENTS**

Arguments, all optional: how many games (default 1), one priority only, and `--auto`.

## Before the first game

1. Run `git status --short` and `git branch --show-current`. Changes inside the folder of an unfinished game (see *Resuming*), or in its catalogue row, are expected. Any other change to a tracked file: stop and tell the user.
2. If already on a `pantheon/queue-*` branch, stay on it: it is a batch in progress, and its catalogue knows what is done. The exception is a branch whose PR was already merged (`gh pr list --head <branch> --state merged`): pushing there would strand the work, so start a new branch from the updated `main`. On `main`, create `pantheon/queue-<AAAA-MM-DD>` (add `-2`, `-3` if it exists). On any other branch, ask the user, since another session may be using it.

## For each game, strictly one after the other

1. Run `node scripts/next-game.mjs [priority]`. It prints how many remain and the next game with its platform. A `RESUME` line is an unfinished game: go to *Resuming* and finish it before taking a new one. Do not pick by hand or reorder. Nothing left → finish.
2. **Twin version**: if `games/` already has the paired version (Pokémon Sword for Shield), skip the game with that reason. The user decides later what to do with it.
3. Create `games/<slug>_trophies/em_andamento.md` before any research. First line: the exact catalogue name, nothing else. Below it, keep short notes a new session would need: platform, the user's answers at the checkpoint, audit rounds done and findings still open. Update it as they happen.
4. Run the `pantheon` skill in full for that title and platform: the three `pantheon-scout` agents in parallel, then design, `validate.mjs`, a cold `pantheon-auditor`, the revision loop, `render.mjs`, the catalogue row and the commit. Save it in `games/<slug>_trophies/`, like the existing lists. The platform is already known, so do not ask.
5. **Checkpoint**: without `--auto`, stop for the user's confirmation as usual. With `--auto`, do not ask; use these defaults and record in `game.notes` that they were defaults:
   - Design for solo, offline play. Online or local multiplayer only where the game has nothing else.
   - Build only on what the scouts confirmed. Leave out facts with `low` confidence or in conflict.
   - Large repetitive post-game content and paid DLC go in separate `dlc` blocks, outside the base Platinum.
6. **Save at each stage**, committing only that game's folder:
   - scouts back and `dossier.json` written → `pantheon(<slug>): research`
   - `trophies.json` designed and passing `validate.mjs`, with `status` still `draft` → `pantheon(<slug>): draft list`
   - list approved and rendered, catalogue row set to `true`, `em_andamento.md` deleted → the final commit of the `pantheon` skill
   Never `git add` everything.
7. **Back up**: after the final commit, or a skip, push the batch branch with `git push -u origin HEAD`. Never push `main`, never force. If the push fails, say so in the report and carry on: the commits are safe locally. Running this command is the user's go-ahead for these commits and pushes, not for a PR or a merge.

## Resuming

If the files in the folder changed in the last 15 minutes and this session did not write them, another session may still be on it: stop and ask. Otherwise read `em_andamento.md` and pick up from the first stage that is missing:

- A scout file missing or not valid JSON → relaunch only that scout. Keep the others.
- All scouts back, no valid `dossier.json` → merge them.
- Dossier ready, no checkpoint answers in the notes → checkpoint. With answers, do not ask again.
- `trophies.json` in `draft` → `validate.mjs`, then the audit, counting the rounds already in the notes.
- `approved` but the final commit is missing → render, catalogue row, delete `em_andamento.md`, commit, push.

## Skipping a game

Add a row to `games/fila_pulados.md` (exact catalogue name, reason in Portuguese), delete the game's `em_andamento.md` if there is one, commit only those changes as `pantheon(queue): skip <name>`, and go on to the next. A skip counts towards the number of games requested. Skip when:

- it can no longer be played (servers closed, delisted online-only game);
- it has no structure to build a verifiable list on;
- it turns out to be on a non-Nintendo platform: also set `exclusivo nintendo (bool)` to `false` in the catalogue, in the same commit;
- with `--auto`, the list is still not approved after the second revision round. Delete `em_andamento.md`, keep the list as `draft` and commit the folder with the skip; the app leaves drafts out. Never mark an unapproved list as `approved`.

If research tools fail for a reason unrelated to the game (usage limit, no network), stop instead of skipping: `em_andamento.md` lets the next run resume.

## At the end

Report in Portuguese, one line per game: trophies, mode, audit verdict and confidence, or why it was skipped. List the defaults and doubtful facts worth a look, and how many games remain. Say whether the branch was pushed. Do not open a PR unless asked.
