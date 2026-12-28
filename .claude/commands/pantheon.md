---
description: Build a Pantheon trophy list for a game
argument-hint: <game title> [platform] [--auto]
allowed-tools: Read, Write, Edit, Bash, WebSearch, WebFetch, Task, Glob, Grep
---

Build a Pantheon trophy list for: **$ARGUMENTS**

Use the `pantheon` skill and follow its pipeline in full — entry gate, mode selection, parallel scouts, dossier checkpoint, design, `validate.mjs`, auditor subagent, revision loop, `render.mjs`, catalogue update, commit, pull request.

If no platform was given, ask which one the player owns before starting. The entry gate depends on it.

When the list is approved, open a PR with only this game (Step 9 of the skill). Do not ask first, with or without `--auto`. Never merge it.

If `--auto` appears in the arguments, skip the dossier checkpoint and run straight through; adding a new row to the catalogue still needs the user's yes. Still report the dossier summary in your final message so the user can spot a bad fact after the fact.
