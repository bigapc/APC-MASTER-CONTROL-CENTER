import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("HERMES prototype enforces DRAFT, NOT_CONNECTED, and isSimulatedDemo: true", () => {
  const pageSource = fs.readFileSync("app/apc-ai/hermes/page.tsx", "utf8");
  assert.match(pageSource, /companion:\s*"HERMES™"/);
  assert.match(pageSource, /status:\s*"DRAFT"/);
  assert.match(pageSource, /connectionState:\s*"NOT_CONNECTED"/);
  assert.match(pageSource, /isSimulatedDemo:\s*true/);
});

test("HERMES page enforces scope separation and human-approval guardrails", () => {
  const pageSource = fs.readFileSync("app/apc-ai/hermes/page.tsx", "utf8");
  assert.match(pageSource, /Enterprise and resource management/);
  assert.match(pageSource, /LHM™/);
  assert.match(pageSource, /APC Command AI/);
  assert.match(pageSource, /Mission Intelligence™/);
  assert.match(pageSource, /Human Authority Gate/);
});
