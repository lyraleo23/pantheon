#!/usr/bin/env node
/**
 * Pantheon — catalog builder
 *
 * The PWA in app/ never reads games/ at runtime: it is a static site. This
 * copies every list into app/public/data/, where Vite publishes it and the
 * service worker precaches it for offline use.
 *
 * Emits:
 *   app/public/data/catalog.json        light index, loaded on startup
 *   app/public/data/games/<slug>.json   the full list, loaded on demand
 *   app/public/data/challenges.json     every challenges/AAAA-MM-N.json, newest first
 *
 * Usage:
 *   node scripts/build-catalog.mjs
 */

import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Runs from the repo root and from inside app/ (as a prebuild hook), so the
// paths hang off this file's own location instead of the working directory.
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const GAMES_DIR = join(ROOT, "games");
const OUT_DIR = join(ROOT, "app", "public", "data");
const OUT_GAMES_DIR = join(OUT_DIR, "games");
const CHALLENGES_DIR = join(ROOT, "challenges");

const TIERS = ["bronze", "silver", "gold", "platinum"];

// Lists keep only genre ids; the site gets each one with its name in both languages.
const VOCABULARY = JSON.parse(readFileSync(join(ROOT, "schema", "genres.json"), "utf8"));

function tags(ids, group, where) {
  const known = new Map(VOCABULARY[group].map((g) => [g.id, g]));
  return (ids ?? []).map((id) => {
    const g = known.get(id);
    if (!g) {
      console.error(`  ❌ ${where}: "${id}" is not in schema/genres.json → ${group}`);
      process.exit(1);
    }
    return { id, name: { en: g.en, pt: g.pt } };
  });
}

function countTiers(trophies) {
  const counts = Object.fromEntries(TIERS.map((t) => [t, 0]));
  for (const t of trophies) counts[t.tier] = (counts[t.tier] || 0) + 1;
  return counts;
}

/**
 * What the site publishes. The working notes, the dropped entries and where the
 * source list came from are about making the list, not playing it: they stay in
 * games/. Anything new in the JSON stays out until it is added here.
 */
function publish({ game, trophies, dlc }) {
  const {
    title, slug, code, targetPlatform, mode, developer, publisher,
    releaseYear, estimatedDifficulty, estimatedHours, listVersion, rulesetVersion,
  } = game;
  return {
    game: {
      title, slug, code, targetPlatform, mode, developer, publisher,
      genres: tags(game.genres, "genres", slug),
      themes: tags(game.themes, "themes", slug),
      releaseYear, estimatedDifficulty, estimatedHours, listVersion, rulesetVersion,
    },
    trophies,
    dlc,
  };
}

/** The card on the home screen. Everything else stays in the per-game file. */
function summarise(data) {
  const { game, trophies } = data;
  const dlc = Array.isArray(data.dlc) ? data.dlc : [];

  // The home screen counts progress without downloading the lists, so it needs
  // the base IDs. Platinum is derived from the others and travels apart.
  const platinum = trophies.find((t) => t.tier === "platinum");
  const trophyIds = trophies.filter((t) => t.tier !== "platinum").map((t) => t.id);

  return {
    trophyIds,
    platinumId: platinum ? platinum.id : null,
    slug: game.slug,
    title: game.title,
    code: game.code,
    targetPlatform: game.targetPlatform,
    mode: game.mode,
    developer: game.developer,
    genres: tags(game.genres, "genres", game.slug),
    themes: tags(game.themes, "themes", game.slug),
    releaseYear: game.releaseYear,
    estimatedDifficulty: game.estimatedDifficulty,
    estimatedHours: game.estimatedHours,
    listVersion: game.listVersion,
    total: trophies.length,
    counts: countTiers(trophies),
    dlcPacks: dlc.length,
    dlcTotal: dlc.reduce((sum, pack) => sum + pack.trophies.length, 0),
  };
}

function run() {
  if (!existsSync(GAMES_DIR)) {
    console.error(`games/ not found at ${GAMES_DIR}`);
    process.exit(1);
  }

  const catalog = [];
  const seen = new Map();
  // slug → every trophy ID in the list, DLC included. Challenges point here.
  const ids = new Map();

  mkdirSync(OUT_GAMES_DIR, { recursive: true });

  for (const entry of readdirSync(GAMES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;

    const file = join(GAMES_DIR, entry.name, "trophies.json");
    if (!existsSync(file)) continue;

    const data = JSON.parse(readFileSync(file, "utf8"));

    // Drafts are committed as a backup while a list is being built.
    if (data.game?.status !== "approved") {
      console.log(`  ⏭️  ${entry.name} — not approved, left out`);
      continue;
    }

    // Directories carry a `_trophies` suffix that the slug does not, so the
    // slug inside the JSON is the only key the app ever uses.
    const slug = data.game?.slug;
    if (!slug) {
      console.error(`  ❌ ${entry.name}: game.slug is missing`);
      process.exit(1);
    }
    if (seen.has(slug)) {
      console.error(`  ❌ ${entry.name}: slug "${slug}" already used by ${seen.get(slug)}`);
      process.exit(1);
    }
    seen.set(slug, entry.name);

    ids.set(slug, new Set([...data.trophies, ...(data.dlc ?? []).flatMap((p) => p.trophies)].map((t) => t.id)));

    writeFileSync(join(OUT_GAMES_DIR, `${slug}.json`), JSON.stringify(publish(data)));
    catalog.push(summarise(data));
    console.log(`  ✅ ${slug} — ${data.trophies.length} trophies`);
  }

  // A renamed or deleted list would otherwise linger in the build and keep
  // being served from the precache.
  for (const stale of readdirSync(OUT_GAMES_DIR)) {
    if (!seen.has(stale.replace(/\.json$/, ""))) {
      rmSync(join(OUT_GAMES_DIR, stale));
      console.log(`  🗑️  removed stale ${stale}`);
    }
  }

  catalog.sort((a, b) => a.title.localeCompare(b.title));

  writeFileSync(
    join(OUT_DIR, "catalog.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), games: catalog }),
  );

  const trophies = catalog.reduce((sum, g) => sum + g.total, 0);
  const dlc = catalog.reduce((sum, g) => sum + g.dlcTotal, 0);
  console.log(`\n  📦 catalog.json — ${catalog.length} games, ${trophies} trophies (+${dlc} DLC)`);

  buildChallenges(ids, new Map(catalog.map((g) => [g.slug, g.trophyIds])));
}

/**
 * The site speaks English and Portuguese, so every text of a challenge comes in
 * both. A plain string is the old format: it still builds, shown as is in both.
 */
function isText(text) {
  if (typeof text === "string") return text.trim() !== "";
  return Boolean(text?.en?.trim() && text?.pt?.trim());
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A month holds up to this many challenges, each in challenges/AAAA-MM-N.json
 * with N from 1 to the limit. Raising it is the only change a bigger month needs.
 */
const MAX_PER_MONTH = 3;
const CHALLENGE_ID = /^(\d{4}-\d{2})-(\d+)$/;

/**
 * Challenges carry an explicit pool of trophies, chosen by the
 * pantheon-challenger agent. The app never interprets the condition, so a pool
 * entry that points nowhere has to fail here, not silently count as zero.
 */
function buildChallenges(ids, baseIds) {
  const challenges = [];
  const files = existsSync(CHALLENGES_DIR)
    ? readdirSync(CHALLENGES_DIR).filter((f) => f.endsWith(".json"))
    : [];

  for (const file of files) {
    const c = JSON.parse(readFileSync(join(CHALLENGES_DIR, file), "utf8"));
    const fail = (msg) => {
      console.error(`  ❌ challenges/${file}: ${msg}`);
      process.exit(1);
    };

    if (!c.id || !c.title || !DAY.test(c.start) || !DAY.test(c.end)) {
      fail("needs id, title, start and end (YYYY-MM-DD)");
    }
    const texts = [
      ["title", c.title],
      ["condition", c.condition],
      ["rationale", c.rationale ?? "-"],
      ...(c.suggestions?.games ?? []).flatMap((g) => [
        [`genre of "${g.title}"`, g.genre ?? "-"],
        [`why of "${g.title}"`, g.why ?? "-"],
      ]),
    ];
    for (const [field, text] of texts) {
      if (!isText(text)) fail(`${field} needs { "en": "…", "pt": "…" }`);
    }
    if (texts.some(([, text]) => typeof text === "string" && text !== "-")) {
      console.log(`  ⚠️  ${c.id} — has text in a single language`);
    }

    // The slot number in the file name is what caps the month: two files can't
    // share a name, so N in 1..MAX_PER_MONTH means at most that many per month.
    const [, month, slot] = CHALLENGE_ID.exec(c.id) ?? [];
    if (!month) fail(`id "${c.id}" must be AAAA-MM-N`);
    if (file !== `${c.id}.json`) fail(`file name must be ${c.id}.json`);
    if (!(Number(slot) >= 1 && Number(slot) <= MAX_PER_MONTH)) {
      fail(`N must be 1 to ${MAX_PER_MONTH}: a month holds at most ${MAX_PER_MONTH} challenges`);
    }
    if (c.start.slice(0, 7) !== month) fail(`start ${c.start} is outside ${month}`);
    if (c.end < c.start) fail("end is before start");
    // An empty pool is allowed only when the challenge suggests games to buy:
    // the theme has no game in the catalog yet, so the page shows the
    // suggestions instead, and the pool is filled once one of them is added.
    if (!Array.isArray(c.pool)) fail("pool must be an array");
    const suggested = c.suggestions?.games ?? [];
    if (c.suggestions) {
      if (!DAY.test(c.suggestions.checkedAt ?? "")) fail("suggestions.checkedAt must be YYYY-MM-DD");
      if (!suggested.length) fail("suggestions.games is empty");
      for (const g of suggested) {
        if (!g.title || !Array.isArray(g.prices)) fail("each suggestion needs title and prices");
        if (g.metacritic !== undefined) {
          const { score, url } = g.metacritic;
          if (!Number.isInteger(score) || score < 0 || score > 100 || !/^https?:\/\//.test(url ?? "")) {
            fail(`suggestion "${g.title}": metacritic needs an integer score 0-100 and an http(s) url`);
          }
        }
        for (const p of g.prices) {
          if (!p.store || !(p.brl >= 0) || !/^https?:\/\//.test(p.url ?? "")) {
            fail(`suggestion "${g.title}": each price needs store, brl and an http(s) url`);
          }
        }
      }
    }
    if (!c.pool.length && !suggested.length) fail("pool is empty (add suggestions if no catalog game fits)");
    const bad = c.pool.filter((p) => !ids.get(p.slug)?.has(p.trophyId));
    if (bad.length) fail(`unknown trophies: ${bad.map((p) => `${p.slug}/${p.trophyId}`).join(", ")}`);

    // countBy "game" and "complete" make the levels count distinct games, so they
    // cap at the number of games in the pool instead of the number of trophies.
    const countBy = c.countBy ?? "trophy";
    if (!["trophy", "game", "complete"].includes(countBy)) {
      fail(`countBy must be "trophy", "game" or "complete"`);
    }
    const byGame = countBy !== "trophy";
    const games = new Set(c.pool.map((p) => p.slug)).size;
    const cap = byGame ? games : c.pool.length;

    // "complete" means the whole base list and nothing else. A gap only warns: a
    // list revised later must not break the build over a challenge of the past.
    if (countBy === "complete") {
      const inPool = new Set(c.pool.map((p) => `${p.slug}/${p.trophyId}`));
      const extra = c.pool.filter((p) => !baseIds.get(p.slug).includes(p.trophyId));
      if (extra.length) {
        fail(`"complete" takes base trophies only, no DLC or platinum: ${extra.map((p) => `${p.slug}/${p.trophyId}`).join(", ")}`);
      }
      for (const slug of new Set(c.pool.map((p) => p.slug))) {
        const missing = baseIds.get(slug).filter((id) => !inPool.has(`${slug}/${id}`));
        if (missing.length) console.log(`  ⚠️  ${c.id} — ${slug} is missing ${missing.join(", ")}`);
      }
    }
    const { mortal, heroi, divino } = c.levels ?? {};
    // With an empty pool there is nothing to cap against yet.
    if (!(0 < mortal && mortal < heroi && heroi < divino && (!c.pool.length || divino <= cap))) {
      fail(`levels must satisfy 0 < mortal < heroi < divino <= ${byGame ? "games" : "pool size"} (${cap})`);
    }

    challenges.push(c);
    const unit = byGame ? `, counted by ${countBy === "complete" ? "completed " : ""}game (${games} games)` : "";
    const tips = suggested.length ? `, ${suggested.length} suggested games` : "";
    console.log(`  🎯 ${c.id} — ${c.title.en ?? c.title}, ${c.pool.length} trophies${unit}${tips}`);
  }

  // Newest month first; inside a month, in slot order.
  challenges.sort(
    (a, b) => b.start.localeCompare(a.start) || a.id.localeCompare(b.id, "en", { numeric: true }),
  );
  writeFileSync(join(OUT_DIR, "challenges.json"), JSON.stringify(challenges));
}

run();
