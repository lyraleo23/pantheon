#!/usr/bin/env node
/**
 * Pantheon — queue of Nintendo exclusives without a trophy list
 *
 * Reads games/catalogo_switch_switch2.md, keeps the exclusives with no list
 * and not in games/fila_pulados.md, ordered by priority, then name.
 * Folders with an em_andamento.md are unfinished games: they come first, as
 * RESUME lines. The first line of that file is the catalogue name.
 * Games finished or skipped in the given origin/<branch> refs (branches of open
 * PRs, already fetched) also stay out of the queue.
 *
 * Usage:
 *   node scripts/next-game.mjs [count] [alta|média|baixa] [origin/<branch> ...]
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const CATALOG = "games/catalogo_switch_switch2.md";
const SKIPPED = "games/fila_pulados.md";
const HEADER = "nome (texto) | switch (bool) | switch 2 (bool) | lista criada (bool) | prioridade (texto) | exclusivo nintendo (bool) | preço eshop br (R$)";
const PRIORITIES = ["alta", "media", "baixa"];

const fold = (s) => s.normalize("NFKD").replace(/[^\x00-\x7f]/g, "").toLowerCase();
const rows = (file) => parse(readFileSync(file, "utf8"));
const parse = (text) =>
  text.split(/\r?\n/).filter((l) => l.startsWith("|"))
    .map((l) => l.trim().replace(/^\|\s*|\s*\|$/g, "").split(" | ").map((c) => c.trim()));
const fail = (msg) => { console.error(`❌ ${msg}`); process.exit(1); };

let count = 1;
let only = null;
const refs = [];
for (const arg of process.argv.slice(2)) {
  if (/^[1-9]\d*$/.test(arg)) count = Number(arg);
  else if (PRIORITIES.includes(fold(arg))) only = fold(arg);
  else if (arg.startsWith("origin/")) refs.push(arg);
  else fail(`Unknown argument: ${arg}`);
}

const [header, , ...games] = rows(CATALOG);
if (header.join(" | ") !== HEADER) fail(`Unexpected columns in ${CATALOG}`);
const skipped = new Set(existsSync(SKIPPED) ? rows(SKIPPED).slice(2).map((r) => r[0]) : []);
for (const name of skipped) if (!games.some((g) => g[0] === name)) fail(`${SKIPPED}: "${name}" is not a catalogue name`);

const inPr = new Set();
for (const ref of refs) {
  const show = (file) => {
    try { return parse(execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] })); }
    catch { return fail(`Cannot read ${file} from ${ref}. Run git fetch first.`); }
  };
  for (const g of show(CATALOG).slice(2)) if (g[3] === "true") inPr.add(g[0]);
  for (const [name] of show(SKIPPED).slice(2)) inPr.add(name);
}

const unfinished = new Map(
  readdirSync("games").map((d) => [`games/${d}`, `games/${d}/em_andamento.md`]).filter(([, f]) => existsSync(f))
    .map(([dir, f]) => [readFileSync(f, "utf8").split(/\r?\n/)[0].trim(), dir]));
for (const [name, dir] of unfinished) if (!games.some((g) => g[0] === name)) fail(`${dir}/em_andamento.md: "${name}" is not a catalogue name`);

const queue = games
  .filter(([name, , , done, prio, exclusive]) =>
    !unfinished.has(name) && done === "false" && exclusive === "true" && !skipped.has(name) && !inPr.has(name) && (!only || fold(prio) === only))
  .map((g) => ({ name: g[0], platform: g[1] === "true" ? "Nintendo Switch" : "Nintendo Switch 2", prio: g[4], key: fold(g[0]) }))
  .sort((a, b) => PRIORITIES.indexOf(fold(a.prio)) - PRIORITIES.indexOf(fold(b.prio)) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));

for (const [name, dir] of unfinished) console.log(`RESUME ${name} | ${dir}`);
console.log(`${queue.length} in the queue, ${skipped.size} skipped`);
for (const g of queue.slice(0, count)) console.log(`${g.name} | ${g.platform} | ${g.prio}`);
