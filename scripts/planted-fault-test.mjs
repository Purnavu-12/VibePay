import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const plantedClient = path.join(ROOT, "app", "dashboard", "_planted_boundary_fault.ts");
const plantedKey = path.join(ROOT, "lib", "_planted_live_key.ts");

try {
  fs.writeFileSync(plantedClient, 'import Stripe from "stripe";\nexport { Stripe };\n');
  const res = spawnSync(process.execPath, [path.join(ROOT, "scripts", "check.mjs")], {
    cwd: ROOT,
    env: { ...process.env, SKIP_TOOLCHAIN: "1" },
    encoding: "utf8",
  });
  assert.notEqual(res.status, 0, "check.mjs must fail on client importing stripe");
  assert.ok((res.stderr || "").includes("Boundary violation"), `Unexpected stderr: ${res.stderr}`);
  process.stdout.write("PLANTED FAULT 1 PASSED: client import of server stripe SDK rejected.\n");
} finally {
  fs.rmSync(plantedClient, { force: true });
}

try {
  const fakeLiveKey = "sk_" + "live_" + "FAKE1234567890TEST";
  fs.writeFileSync(plantedKey, `export const leaked = "${fakeLiveKey}";\n`);
  const res = spawnSync(process.execPath, [path.join(ROOT, "scripts", "check.mjs")], {
    cwd: ROOT,
    env: { ...process.env, SKIP_TOOLCHAIN: "1" },
    encoding: "utf8",
  });
  assert.notEqual(res.status, 0, "check.mjs must fail on sk_live_ key pattern");
  assert.ok((res.stderr || "").includes("Secret violation"), `Unexpected stderr: ${res.stderr}`);
  process.stdout.write("PLANTED FAULT 2 PASSED: sk_live_ key pattern rejected.\n");
} finally {
  fs.rmSync(plantedKey, { force: true });
}

const staleRes = spawnSync(
  process.execPath,
  [path.join(ROOT, "verification", "drive.mjs"), "--sha", "0000000000000000000000000000000000000000"],
  { cwd: ROOT, encoding: "utf8" }
);
assert.notEqual(staleRes.status, 0, "drive.mjs must reject mismatched candidate SHA");
assert.ok((staleRes.stderr || "").includes("HEAD SHA mismatch"), `Unexpected stderr: ${staleRes.stderr}`);
process.stdout.write("PLANTED FAULT 3 PASSED: stale candidate SHA rejected.\n");
