#!/usr/bin/env node
/**
 * Copies sibling drop folders from the Project store into src/modules/.
 * Run from /agent/g-type-service: node scripts/integrate-modules.mjs
 */
import { cpSync, existsSync, readdirSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const storeModules = "/cursor/stores/self/internal/g-type-modules";
const targets = ["library-home", "editor-suite", "lab-profile"];

let copied = 0;
for (const name of targets) {
  const src = join(storeModules, name);
  const dest = join(root, "src/modules", name);
  if (!existsSync(src)) {
    console.log(`skip ${name}: no drop at ${src}`);
    continue;
  }
  const files = readdirSync(src).filter((f) => f !== ".gitkeep" && f !== "README.md");
  if (files.length === 0) {
    console.log(`skip ${name}: drop folder empty`);
    continue;
  }
  // Require an index entry
  const hasIndex = files.some(
    (f) => f === "index.tsx" || f === "index.ts" || f === "index.jsx" || f === "index.js",
  );
  if (!hasIndex) {
    console.warn(`skip ${name}: missing index.tsx/ts (found: ${files.join(", ")})`);
    continue;
  }
  mkdirSync(dirname(dest), { recursive: true });
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
  console.log(`integrated ${name} → src/modules/${name}`);
  copied += 1;
}

console.log(copied ? `done: ${copied} module(s)` : "nothing to integrate");
process.exit(0);
