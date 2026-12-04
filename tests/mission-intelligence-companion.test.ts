import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("Mission Intelligence prototype enforces DRAFT, NOT_CONNECTED, and isSimulatedDemo: true", () => {
  const pageSource = fs.readFileSync("app/apc-ai/mission-intelligence/page.tsx", "utf8");
  assert.match(pageSource, /companion:\s*"Mission Intelligence™"/);
  assert.match(pageSource, /status:\s*"DRAFT"/);
  assert.match(pageSource, /connectionState:\s*"NOT_CONNECTED"/);
  assert.match(pageSource, /isSimulatedDemo:\s*true/);
});

test("Mission Intelligence page enforces scope separation and human-approval guardrails", () => {
  const pageSource = fs.readFileSync("app/apc-ai/mission-intelligence/page.tsx", "utf8");
  assert.match(pageSource, /Mission alignment, strategic impact synthesis/);
  assert.match(pageSource, /LHM™/);
  assert.match(pageSource, /HERMES™/);
  assert.match(pageSource, /APC Command AI/);
  assert.match(pageSource, /Human Authority Gate/);
});
