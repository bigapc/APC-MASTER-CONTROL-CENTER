import test from "node:test";
import assert from "node:assert/strict";
import type { AccessClassification } from "../lib/bot-studio/catalog";
import { LHM_KNOWLEDGE_REGISTRY } from "../lib/ai/lhm/index.ts";
import {
  LHM_ENVIRONMENT_POLICIES,
  LHM_MEMORY_META,
  getAuthorizedLhmKnowledgeSources,
} from "../lib/ai/lhm/memory";

test("LHM knowledge registry covers all seven access classes and remains simulated", () => {
  const classifications: AccessClassification[] = [
    "public_approved",
    "leadership_restricted",
    "operator_scoped",
    "academy_certified",
    "partner_approved",
    "internal_staff",
    "franchise_approved",
  ];

  assert.deepEqual(
    [...new Set(LHM_KNOWLEDGE_REGISTRY.map((source) => source.accessClassification))].sort(),
    [...classifications].sort(),
  );
  for (const src of LHM_KNOWLEDGE_REGISTRY) {
    assert.equal(src.lifecycleStatus, "DRAFT");
    assert.equal(src.connectionStatus, "NOT_CONNECTED");
    assert.equal(src.requiresHumanApproval, true);
    assert.equal(src.boundary.isSimulatedDemo, true);
  }
});

test("LHM memory enforces Environment A/B isolation, leadership pilot gate, and classification scoping", () => {
  assert.equal(LHM_MEMORY_META.pilotAudience, "apc_leadership");
  assert.equal(LHM_MEMORY_META.status, "DRAFT");
  assert.equal(LHM_MEMORY_META.connectionState, "NOT_CONNECTED");
  assert.equal(LHM_MEMORY_META.isSimulatedDemo, true);
  for (const env of Object.values(LHM_ENVIRONMENT_POLICIES)) {
    assert.equal(env.privateByDefault, true);
    assert.equal(env.crossUserRetrievalAllowed, false);
    assert.equal(env.covertMonitoringAllowed, false);
    assert.equal(env.humanApprovalRequiredForActions, true);
  }
  assert.equal(getAuthorizedLhmKnowledgeSources(["public_approved", "leadership_restricted"], false).length, 0);
  const authorized = getAuthorizedLhmKnowledgeSources(["public_approved", "leadership_restricted"], true);
  assert.deepEqual(authorized.map((s) => s.id), ["APC-KNOW-001", "APC-KNOW-002"]);
});

test("LHM grants return only matching classes and deny non-pilot callers", () => {
  const classifications: AccessClassification[] = [
    "public_approved",
    "leadership_restricted",
    "operator_scoped",
    "academy_certified",
    "partner_approved",
    "internal_staff",
    "franchise_approved",
  ];

  assert.deepEqual(
    getAuthorizedLhmKnowledgeSources(classifications, false),
    [],
  );

  for (const classification of classifications) {
    const expected = LHM_KNOWLEDGE_REGISTRY
      .filter((source) => source.accessClassification === classification)
      .map((source) => source.id);
    const actual = getAuthorizedLhmKnowledgeSources([classification], true);

    assert.deepEqual(actual.map((source) => source.id), expected);
    assert.ok(actual.every((source) => source.accessClassification === classification));
  }
});
