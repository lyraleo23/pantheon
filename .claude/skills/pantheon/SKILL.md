---
name: pantheon
description: Build a custom trophy/achievement list for a video game that has no native achievements on the player's platform. Use this skill whenever the user names a game and asks for a trophy list, achievement list, platinum list, or custom achievements — and also whenever they mention Pantheon, ask to port achievements from one platform to another, ask to audit or revise an existing list in games/, or say something like "make a list for X on Switch". Trigger even if they do not use the word "trophy".
---

# Pantheon

Build trophy lists for games that lack native achievements on the player's platform.

The rules live in `rules/pantheon_rules_v2.md`. **Read that file before designing any list** — this skill is the pipeline, that file is the law. When they disagree, the ruleset wins.

## What actually goes wrong

Two failure modes account for nearly every bad list:

1. **Fabricated facts.** Inventing a boss, a collectible count, or a region that does not exist in this game. A beautifully formatted list full of wrong facts is worse than no list, because the player only discovers the error hours in.
2. **Self-approval.** Designing a list and then auditing it yourself, which reliably produces "looks good to me." The auditor subagent exists precisely so the audit happens in a context that never saw the design reasoning.

The pipeline below is built around avoiding those two things. Do not collapse the steps.

## Pipeline

### Step 0 — Entry gate

Before anything else, determine whether the **target platform's** version of the game already has native achievements. Ask which platform the player owns if it was not stated.

- Native achievements exist on the target platform → **stop**. Tell the user the native list already covers it. Do not build a list.
- The gate is per game + platform. Hollow Knight has Steam achievements and none on Switch — valid on Switch, invalid on Steam.
- Exception: achievements tracked only by a publisher account service (Rockstar Social Club, Ubisoft Connect…) do not block the gate — build a **mirror** list per the ruleset's *Account-tracked achievements* section.

### Step 1 — Mode selection

Check whether any *other* platform has a native list for this game.

| Finding | Mode |
|---|---|
| Native list exists elsewhere | 🔁 **Port** |
| No native list anywhere | 🌱 **Genesis** |

Prefer Port whenever available. A native list is verified ground truth and removes the biggest source of error. Rule 22 governs it.

### Step 2 — Scout (parallel subagents)

Launch **three `pantheon-scout` subagents in a single turn**, each with a different beat. Parallel matters here: one agent trying to cover everything produces thin coverage everywhere.

| Scout | Covers |
|---|---|
| A | Campaign structure, mandatory and optional bosses, story milestones, endings, and how sources classify the game (genres and themes) |
| B | Collectibles, side quests, secret areas, minigames, post-game, DLC |
| C | Progression systems, trackable in-game statistics, missable content, RNG systems, **version differences between the target platform and others** |

In Port Mode, add a fourth scout to retrieve the complete native list from the source platform, with names and descriptions.

Merge the results into `games/<slug>/dossier.json`. Where scouts disagree on a fact, keep both claims and flag the conflict — do not silently pick one.

### Step 3 — Checkpoint (default on)

Present a compact summary of the dossier to the user: content covered, trackable statistics found, missables, version differences, conflicts between scouts. Ask them to confirm or correct.

This costs the user thirty seconds and prevents a wrong fact from propagating through the entire list. Skip it only when the user passes `--auto`.

### Step 4 — Design

Write `games/<slug>/trophies.json` against `schema/trophy_list.schema.json`.

Genesis Mode: design from the dossier, applying Rules 3–21.

Port Mode: run the four passes of Rule 22 in order — Import, Filter, Prune, Complete. The Prune pass is the one people skip and it is the one that creates impossible trophies. Record every dropped native entry in `excluded` with its reason.

While designing, hold on to these:

- **Every trophy needs a `verification` field that names where in the game the player confirms it.** If you cannot write that sentence honestly, the trophy violates Rule 1 and should not exist.
- Trophy names and descriptions are always in **English**, including ported ones.
- A trophy's `notes` show on the public site: write them as a tip for the player (what to do first, what can be missed), never as design reasoning or rule numbers. That goes in `game.notes`, which is not published.
- The Platinum gets a thematic name (Rule 18), sits last, and is always `origin: original`.
- IDs run `CODE-001` upward with no gaps. Pick a short uppercase `code` from the title.
- Choose `game.slug` with care: it becomes the page address and cannot change after the list is published.
- Classify the game in `game.genres` and `game.themes` — see *Genres and themes* below.

### Step 5 — Mechanical validation

```bash
node scripts/validate.mjs games/<slug>/trophies.json
```

Fix every ❌ before continuing. Warnings are judgment calls: either fix them or justify them in `game.notes`. Do not proceed to audit with errors outstanding — you would be spending an auditor's attention on things a script already caught.

### Step 6 — Audit

Launch one `pantheon-auditor` subagent. Give it the path to `trophies.json`, the dossier, and the ruleset — and **nothing about your design reasoning**. Its verdict is only worth something if it is reading the list cold.

If the list is already on the site (approved in `origin/main`), also give it the published `game.slug` and each trophy ID with its name, taken from `git show origin/main:games/<folder>/trophies.json`. It cannot read git, and it needs them to check that nothing changed.

It returns `approve`, `revise` with specific findings, or `reject`.

### Step 7 — Revision loop

Address the findings and re-audit. **Maximum two revision rounds.** If the list is still not approved after the second, stop and bring the disagreement to the user — a third automated round usually means the problem is a judgment call that needs a human, not another pass.

### Step 8 — Render and finish

```bash
node scripts/render.mjs games/<slug>/trophies.json
```

Set `game.status` to `approved`, then update the game catalogue.

**Catalogue** — `games/catalogo_switch_switch2.md` tracks every Switch and Switch 2 game and which ones already have a list. It applies when the list covers a version playable on Switch or Switch 2; for any other platform, skip it and say so. A Wii U list does not count for a Switch release with different content (Mario Kart 8 vs. Mario Kart 8 Deluxe).

Search it by the distinctive part of the title, ignoring case, accents and edition suffixes ("HD", "Definitive Edition", "– Nintendo Switch 2 Edition"): the row is often named slightly differently from `game.title`.

- **Row found** → set `lista criada (bool)` to `true` on that row. Change nothing else. If more than one row could be the game, ask the user which.
- **No row** → the game is new to the catalogue. Show the user the row you intend to add and **wait for a yes**, even with `--auto`. Then insert it in alphabetical order (leading "The" counts) with `lista criada (bool)` already `true`. If the user says no, leave the catalogue alone and carry on.

Columns of a new row:

| Column | Value |
|---|---|
| `nome (texto)` | Official title |
| `switch (bool)` | `true` if released on Switch |
| `switch 2 (bool)` | `true` only with its own Switch 2 version or Edition; backward compatibility and free updates do not count |
| `lista criada (bool)` | `true` |
| `prioridade (texto)` | `alta`: published by Nintendo, or a Wikipedia article of 30 KB or more. `média`: a smaller article. `baixa`: no article, or an arcade re-release |
| `exclusivo nintendo (bool)` | `true` if only ever released on Nintendo consoles, older ones included; `false` if on anything else; `?` if unknown |
| `preço eshop br (R$)` | Regular price on the Brazilian eShop, not the sale price: `329,90`; `0,00` if free; `-` if not sold there; `?` if unknown |

Edit only that one line; never re-sort or rewrite the file. Then commit the list and the catalogue together:

```
pantheon(<slug>): add trophy list — <N> trophies, <mode> mode
```

Note that `render.mjs` never overwrites an existing `progress.md`. That file is the player's own record.

### Step 9 — Pull request

Inside `/pantheon-next`, skip this step: that command opens one PR for the whole batch.

Otherwise, once the list is approved, open a PR with **only this game**, without asking. Running the pipeline is the user's go-ahead for the commit, the push and the PR, but never for a merge. A list that was not approved gets no PR.

1. **Branch** — do this right before the commit of Step 8, and before editing the catalogue. Run `git fetch origin`, then `git switch --no-track -c pantheon/<slug> origin/main` (add `-2`, `-3` if the name exists). If already on this game's own branch and its PR is not merged, stay there. If git refuses to switch, or tracked files outside this game's folder have changes, or another game's folder has an `em_andamento.md`, another session may be using the folder: stop and tell the user. Never stash or discard.
2. **Check** — `git diff --stat origin/main...HEAD` after the commit must show only this game's folder and its catalogue row.
3. **Push** — `git push -u origin HEAD`. Never push `main`, never force.
4. **Open** — `gh pr create --base main`, title `pantheon: <game title>`. If the branch already has an open PR, the push updated it: refresh its body with `gh pr edit` instead. If `gh` has more than one account, use the one with write access to the repo.

The body is in Portuguese: a table with game, number of trophies (DLC blocks apart), mode, and audit round and confidence; the validator warnings left; and what still has to be confirmed in the game.

Give the user the PR link in the final message. If the push or the PR fails, say so with the error; the commit is safe locally.

## Genres and themes

`schema/genres.json` holds the vocabulary: the TrueAchievements "Genre or Theme" list, 88 genres and 14 themes, each with an `id`. A list stores ids only, never names or free text.

- **`genres`** (required, one or more): what a player would filter by to find this game. Usually 1–3, at most 4. Start from the main genre, then add the structure tags that define the game: Open World, Metroidvania, Roguelite, Sandbox, Turn Based, Real Time.
- **Pair a specific genre with its broad one** when the list has both: Shooter with First Person Shooter or Third Person Shooter, Racing with Arcade Racing or Simulation Racing, Sports with the sport itself (Golf, Basketball…), Strategy with Turn Based or Real Time.
- **`themes`** (optional, 0–3): only when the theme is central to the setting or tone — Fantasy, Science fiction, Horror, Warfare, Comedy, Mystery. Kids only for games made for young children. Leave it empty rather than guess.
- If the same game has a TrueAchievements or TrueTrophies page, its genres are the first reference. Otherwise map from Scout A's findings: the publisher, the store page and the Wikipedia infobox.
- An id that is not in the vocabulary is a validation error. If a game truly fits none, pick the nearest and say why in `game.notes`; never add ids to `schema/genres.json` by hand.

## Directory layout

```
games/<slug>/
├── trophies.json    ← source of truth, the only file you edit by hand
├── dossier.json     ← scout research, kept for future revisions
├── trophies.md      ← generated
└── progress.md      ← generated once, then owned by the player
```

## Other jobs

**Auditing an existing list** — skip to Step 6. Run the validator first anyway; it is nearly free.

**Revising a list** — edit `trophies.json`, bump `game.listVersion`, validate, audit, render, then commit and open the PR (Step 9). Never renumber existing IDs; retired trophy IDs are not reused.

**Never change `game.slug` once the list is in `main`**, not even to fix a typo or follow a new title: change `game.title` instead. The slug is the page address (`/game/<slug>/`) and the key of every player's saved progress, so a new one breaks shared links and makes that progress disappear. Challenge pools point to it too. If the user asks for the change, explain this and wait for a yes.

**Adding DLC (Rule 14)** — a separate list under `dlc`. It never affects the base Platinum. Commit and open the PR (Step 9).
