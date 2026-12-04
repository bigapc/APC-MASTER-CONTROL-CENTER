import test from "node:test";
import assert from "node:assert/strict";
import {
  APC_KNOWLEDGE_SOURCE_REGISTRY,
  BOT_STUDIO_CATALOG_META,
  BOT_STUDIO_PRICING_MATRIX,
} from "../lib/bot-studio/catalog";
import {
  LHM_ENVIRONMENT_POLICIES,
  LHM_MEMORY_META,
  getAuthorizedLhmKnowledgeSources,
} from "../lib/ai/lhm/memory";

test("Bot Studio catalog enforces DRAFT, NOT_CONNECTED, isSimulatedDemo: true, 8 sources, and 4 tiers", () => {
  assert.equal(BOT_STUDIO_CATALOG_META.status, "DRAFT");
  assert.equal(BOT_STUDIO_CATALOG_META.connectionState, "NOT_CONNECTED");
  assert.equal(BOT_STUDIO_CATALOG_META.isSimulatedDemo, true);
  assert.equal(APC_KNOWLEDGE_SOURCE_REGISTRY.length, 8);
  assert.equal(BOT_STUDIO_PRICING_MATRIX.length, 4);
  for (const src of APC_KNOWLEDGE_SOURCE_REGISTRY) {
    assert.equal(src.status, "DRAFT");
    assert.equal(src.connectionState, "NOT_CONNECTED");
    assert.equal(src.isSimulatedDemo, true);
  }
  for (const tier of BOT_STUDIO_PRICING_MATRIX) {
    assert.equal(tier.status, "DRAFT");
    assert.equal(tier.connectionState, "NOT_CONNECTED");
    assert.equal(tier.isSimulatedDemo, true);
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
  assert.deepEqual(authorized.map((s) => s.sourceId), ["APC-KNOW-001", "APC-KNOW-002"]);
});
