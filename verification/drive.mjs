import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const EVIDENCE_DIR = path.join(ROOT, "verification", "evidence");

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

function getHeadSha() {
  return execSync("git rev-parse HEAD", { cwd: ROOT, encoding: "utf8" }).trim();
}

async function run() {
  const expectedSha = getArg("--sha");
  const actualSha = getHeadSha();
  if (expectedSha && expectedSha !== actualSha) {
    throw new Error(`HEAD SHA mismatch: expected ${expectedSha}, actual ${actualSha}. Refusing stale verification.`);
  }
  if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith("sk_live_")) {
    throw new Error("Refusing verification with live Stripe key (sk_live_).");
  }

  const baseUrl = process.env.BASE_URL || null;
  const checks = [];

  if (baseUrl) {
    for (const p of ["/", "/dashboard", "/vibepay.js", "/test-checkout.html"]) {
      const res = await fetch(`${baseUrl}${p}`);
      assert.equal(res.status, 200, `${p} must return 200`);
      checks.push({ flow: `get-${p}`, status: "pass", httpStatus: res.status });
    }
    const unauth = await fetch(`${baseUrl}/api/projects`);
    assert.equal(unauth.status, 401, "GET /api/projects without auth must return 401");
    checks.push({ flow: "projects-unauth-401", status: "pass", httpStatus: unauth.status });

    const badPay = await fetch(`${baseUrl}/api/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: -1, projectId: "vp_test", developerEmail: "test@example.com" }),
    });
    assert.equal(badPay.status, 400, "POST /api/pay with negative amount must return 400");
    checks.push({ flow: "pay-invalid-amount-400", status: "pass", httpStatus: badPay.status });
  } else {
    checks.push({
      flow: "http-smoke",
      status: "skipped",
      reason: "Set BASE_URL=http://127.0.0.1:3000 to run safe non-live HTTP smoke checks.",
    });
  }

  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const evidencePath = path.join(EVIDENCE_DIR, "latest-run.json");
  const evidence = {
    schemaVersion: 1,
    commitSha: actualSha,
    timestamp: new Date().toISOString(),
    verdict: baseUrl ? "pass" : "inconclusive",
    note: baseUrl
      ? "Safe non-live smoke checks passed; live Stripe test-mode checkout not executed."
      : "No BASE_URL provided; only SHA binding verified. Run with BASE_URL for HTTP smoke checks.",
    checks,
  };
  fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
  process.stdout.write(JSON.stringify({ verdict: evidence.verdict, commitSha: actualSha, evidencePath }, null, 2) + "\n");
}

run().catch((err) => {
  process.stderr.write(`VERIFICATION FAILED: ${err.message}\n`);
  process.exit(1);
});
