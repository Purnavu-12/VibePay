import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const errors = [];

const REQUIRED_FILES = [
  "AGENTS.md",
  "AGENT.md",
  ".agents/agents/README.md",
  ".agents/skills/product-verify/SKILL.md",
  ".agents/skills/correct-into-check/SKILL.md",
  "verification/feature-map.md",
  "verification/drive.mjs",
  "memory/ledger.md",
];

for (const rel of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    errors.push(`Missing required Antigravity setup file: ${rel}`);
  }
}

function walkFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git", ".worktrees", "data", "verification"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

const clientCandidates = [
  ...walkFiles(path.join(ROOT, "public"), [".js", ".mjs", ".html"]),
  path.join(ROOT, "app", "page.tsx"),
  path.join(ROOT, "app", "providers.tsx"),
  ...walkFiles(path.join(ROOT, "app", "dashboard"), [".ts", ".tsx"]),
].filter((f) => fs.existsSync(f));

for (const file of clientCandidates) {
  const src = fs.readFileSync(file, "utf8");
  const rel = path.relative(ROOT, file);
  if (/from\s+["']stripe["']|require\(\s*["']stripe["']\s*\)/.test(src)) {
    errors.push(
      `Boundary violation in ${rel}: client code must not import the server 'stripe' SDK. ` +
      `Route payment creation through POST /api/pay instead.`
    );
  }
  if (/from\s+["']@\/lib\/store["']|from\s+["'][^"']*lib\/store["']/.test(src)) {
    errors.push(
      `Boundary violation in ${rel}: client code must not import lib/store.ts (uses Node fs). ` +
      `Call /api/projects instead.`
    );
  }
}

const secretPatterns = [
  { label: "live Stripe secret key (sk_live_)", re: /\bsk_live_[A-Za-z0-9]{10,}\b/ },
  { label: "live Stripe restricted key (rk_live_)", re: /\brk_live_[A-Za-z0-9]{10,}\b/ },
  { label: "Stripe webhook secret (whsec_)", re: /\bwhsec_[A-Za-z0-9]{10,}\b/ },
  { label: "private key block", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { label: "GitHub token (ghp_)", re: /\bghp_[A-Za-z0-9]{30,}\b/ },
];

for (const file of walkFiles(ROOT, [".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".yml", ".yaml", ".html"])) {
  const rel = path.relative(ROOT, file);
  if (rel === path.join("scripts", "check.mjs")) continue;
  const src = fs.readFileSync(file, "utf8");
  for (const { label, re } of secretPatterns) {
    if (re.test(src)) {
      errors.push(`Secret violation (${label}) detected in ${rel}. Remove credentials from Git immediately.`);
    }
  }
}

if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith("sk_live_")) {
  errors.push("STRIPE_SECRET_KEY starts with sk_live_. Only Stripe test mode (sk_test_) is permitted.");
}

if (errors.length === 0 && process.env.SKIP_TOOLCHAIN !== "1") {
  try {
    const tscBin = path.join(ROOT, "node_modules", "typescript", "bin", "tsc");
    const eslintBin = path.join(ROOT, "node_modules", "eslint", "bin", "eslint.js");
    if (!fs.existsSync(tscBin) || !fs.existsSync(eslintBin)) {
      errors.push("Dependencies missing (node_modules/). Run npm ci first.");
    } else {
      execFileSync(process.execPath, [tscBin, "--noEmit"], { cwd: ROOT, stdio: "inherit" });
      execFileSync(process.execPath, [eslintBin, "."], { cwd: ROOT, stdio: "inherit" });
    }
  } catch {
    errors.push("TypeScript typecheck or ESLint failed.");
  }
}

if (errors.length > 0) {
  process.stderr.write("CHECK FAILED:\n" + errors.map((e) => `- ${e}`).join("\n") + "\n");
  process.exit(1);
}

process.stdout.write("CHECK PASSED (setup files, client/server boundaries, secret/live-key scan, tsc, eslint).\n");
