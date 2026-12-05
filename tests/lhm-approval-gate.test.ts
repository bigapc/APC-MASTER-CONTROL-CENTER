import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDraftApprovalPacket,
  type CompanionId,
} from '../lib/ai/lhm/approval-gate.ts';

const companions: readonly CompanionId[] = [
  'LHM',
  'HERMES',
  'MISSION_INTELLIGENCE',
];

for (const companion of companions) {
  test(
    `creates a non-autonomous simulated packet for ${companion} starting in PENDING_HUMAN_REVIEW`,
    () => {
      const packetId = `pkt-${companion.toLowerCase()}-001`;
      const packet = createDraftApprovalPacket({
        packetId,
        companion,
        proposedAction: 'Draft leadership pilot review summary',
        targetScope: 'apc-mcc/reconciliation-review',
      });

      assert.equal(packet.packetId, packetId);
      assert.equal(packet.companion, companion);
      assert.equal(packet.requiresHumanApproval, true);
      assert.equal(packet.autoExecuted, false);
      assert.equal(packet.isSimulatedDemo, true);
      assert.equal(packet.connectionStatus, 'NOT_CONNECTED');
      assert.equal(packet.status, 'PENDING_HUMAN_REVIEW');
    },
  );
}

test('preserves caller-provided action and scope metadata', () => {
  const packet = createDraftApprovalPacket({
    packetId: 'pkt-scope-check-002',
    companion: 'LHM',
    proposedAction: 'Prepare read-only access check request',
    targetScope: 'leadership_restricted',
  });

  assert.equal(packet.proposedAction, 'Prepare read-only access check request');
  assert.equal(packet.targetScope, 'leadership_restricted');
  assert.equal(packet.requiresHumanApproval, true);
  assert.equal(packet.autoExecuted, false);
  assert.equal(packet.status, 'PENDING_HUMAN_REVIEW');
});
