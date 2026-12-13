#!/usr/bin/env node
// Taste guard: keeps the local taste/ folder out of git and, when a local
// banned-name list exists, fails if any tracked file mentions one of its names.
// See taste.example/README.md. No dependencies.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
  .split("\0")
  .filter(Boolean);

let failed = false;

const trackedTaste = tracked.filter((p) => p === "taste" || p.startsWith("taste/"));
if (trackedTaste.length) {
  failed = true;
  console.error(`taste-guard: ${trackedTaste.length} file(s) under taste/ are tracked by git:`);
  for (const p of trackedTaste.slice(0, 20)) console.error(`  ${p}`);
  console.error("  Run: git rm -r --cached taste");
}

const listPath = join(root, "taste", "banned.txt");
if (!existsSync(listPath)) {
  console.log("taste-guard: taste/banned.txt not found, skipping the name check.");
} else {
  const patterns = readFileSync(listPath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const m = l.match(/^\/(.+)\/$/);
      const src = m ? m[1] : l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return { label: l, re: new RegExp(src, "i") };
    });
  const MAX = 2 * 1024 * 1024;
  let hits = 0;
  for (const rel of tracked) {
    if (rel.startsWith("taste/") || rel.startsWith("taste.example/")) continue;
    const abs = join(root, rel);
    let st;
    try {
      st = statSync(abs);
    } catch {
      continue;
    }
    if (!st.isFile() || st.size > MAX) continue;
    const buf = readFileSync(abs);
    if (buf.subarray(0, 8000).includes(0)) continue; // binary
    const lines = buf.toString("utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      for (const { label, re } of patterns) {
        if (re.test(lines[i]) || re.test(rel)) {
          hits++;
          if (hits <= 50)
            console.error(`taste-guard: ${rel}:${i + 1} mentions a banned name (${label})`);
          break;
        }
      }
    }
  }
  if (hits) {
    failed = true;
    console.error(`taste-guard: ${hits} line(s) mention names from taste/banned.txt.`);
  } else {
    console.log(`taste-guard: no banned names found (${patterns.length} checked).`);
  }
}

process.exit(failed ? 1 : 0);
