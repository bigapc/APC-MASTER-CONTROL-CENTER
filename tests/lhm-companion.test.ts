import assert from 'node:assert/strict';
import test from 'node:test';
import { LHM_INTERACTION_MODES, LHM_KNOWLEDGE_REGISTRY, LHM_PILOT_COHORT, LHM_SUBSCRIPTION_TIERS, getLhmPrivacyBoundary, runSimulatedLhmSession } from '../lib/ai/lhm/index.ts';

test('LHM defines 8 modes, 8 classified knowledge sources, and 4 draft tiers', () => {
  assert.equal(LHM_INTERACTION_MODES.length, 8);
  assert.equal(LHM_KNOWLEDGE_REGISTRY.length, 8);
  assert.equal(LHM_SUBSCRIPTION_TIERS.length, 4);
  for (const mode of LHM_INTERACTION_MODES) {
    assert.equal(mode.recordStatus, 'DRAFT');
    assert.equal(mode.integrationStatus, 'NOT_CONNECTED');
    assert.equal(mode.isSimulatedDemo, true);
  }
  for (const src of LHM_KNOWLEDGE_REGISTRY) {
    assert.ok(src.classification);
    assert.ok(Array.isArray(src.permittedConsumers) && src.permittedConsumers.length > 0);
    assert.equal(src.recordStatus, 'DRAFT');
    assert.equal(src.integrationStatus, 'NOT_CONNECTED');
    assert.equal(src.isSimulatedDemo, true);
  }
  for (const tier of LHM_SUBSCRIPTION_TIERS) {
    assert.equal(tier.billingModel, 'DRAFT_PLACEHOLDER');
    assert.equal(tier.recordStatus, 'DRAFT');
    assert.equal(tier.integrationStatus, 'NOT_CONNECTED');
    assert.equal(tier.isSimulatedDemo, true);
  }
});

test('LHM enforces apc_leadership pilot guard and personal/organizational isolation', () => {
  assert.equal(LHM_PILOT_COHORT, 'apc_leadership');
  const blocked = runSimulatedLhmSession({ callerCohort: 'employee', workspace: 'personal', mode: 'reflection', topic: 'Weekly check-in' });
  assert.equal(blocked.allowed, false);
  const allowed = runSimulatedLhmSession({ callerCohort: 'apc_leadership', workspace: 'organizational', mode: 'leadership', topic: 'Pilot plan', knowledgeSourceIds: ['APC-KNOW-001', 'APC-KNOW-002'] });
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.referencedSources.length, 2);
  assert.equal(allowed.referencedSources[0]?.classification, 'public_approved');
  assert.equal(allowed.referencedSources[1]?.classification, 'leadership_restricted');
  assert.notEqual(getLhmPrivacyBoundary('personal').memoryRetentionPolicy, getLhmPrivacyBoundary('organizational').memoryRetentionPolicy);
});
