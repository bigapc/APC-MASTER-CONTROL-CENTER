import assert from 'node:assert/strict';
import test from 'node:test';
import { LHM_INTERACTION_MODES, LHM_KNOWLEDGE_REGISTRY, LHM_PILOT_COHORT, getLhmPrivacyBoundary, runSimulatedLhmSession } from '../lib/ai/lhm/index.ts';

test('LHM defines 8 modes and 8 draft knowledge sources in nonconnected demo mode', () => {
  assert.equal(LHM_INTERACTION_MODES.length, 8);
  assert.equal(LHM_KNOWLEDGE_REGISTRY.length, 8);
  for (const mode of LHM_INTERACTION_MODES) {
    assert.equal(mode.recordStatus, 'DRAFT');
    assert.equal(mode.integrationStatus, 'NOT_CONNECTED');
    assert.equal(mode.isSimulatedDemo, true);
  }
});

test('LHM enforces apc_leadership pilot guard and personal/organizational isolation', () => {
  assert.equal(LHM_PILOT_COHORT, 'apc_leadership');
  const blocked = runSimulatedLhmSession({ callerCohort: 'employee', workspace: 'personal', mode: 'reflection', topic: 'Weekly check-in' });
  assert.equal(blocked.allowed, false);
  const allowed = runSimulatedLhmSession({ callerCohort: 'apc_leadership', workspace: 'organizational', mode: 'leadership', topic: 'Pilot plan', knowledgeSourceIds: ['APC-KNOW-001', 'APC-KNOW-002'] });
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.referencedSources.length, 2);
  assert.notEqual(getLhmPrivacyBoundary('personal').memoryRetentionPolicy, getLhmPrivacyBoundary('organizational').memoryRetentionPolicy);
});
