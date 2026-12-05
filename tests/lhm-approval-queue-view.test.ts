import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildApprovalQueueSlice } from '../lib/ai/lhm/approval-queue-view.ts';

const unsortedPackets = [
  createDraftApprovalPacket({
    packetId: 'pkt-003',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Audit knowledge registry entries',
    targetScope: 'apc-mcc/z-registry',
  }),
  createDraftApprovalPacket({
    packetId: 'pkt-001',
    companion: 'LHM',
    proposedAction: 'Draft leadership pilot review',
    targetScope: 'apc-mcc/m-leadership',
  }),
  createDraftApprovalPacket({
    packetId: 'pkt-002',
    companion: 'HERMES',
    proposedAction: 'Prepare dispatch route preview',
    targetScope: 'apc-mcc/a-dispatch',
  }),
];

test('sorts by packet ID by default without mutating the source array', () => {
  const snapshot = unsortedPackets.map((packet) => ({ ...packet }));

  const result = buildApprovalQueueSlice(unsortedPackets);

  assert.deepEqual(
    result.map((packet) => packet.packetId),
    ['pkt-001', 'pkt-002', 'pkt-003'],
  );
  assert.deepEqual(unsortedPackets, snapshot);
});

test('sorts by companion and target scope across packets', () => {
  const byCompanion = buildApprovalQueueSlice(unsortedPackets, {
    sortBy: 'companion',
  });
  assert.deepEqual(
    byCompanion.map((packet) => packet.companion),
    ['HERMES', 'LHM', 'MISSION_INTELLIGENCE'],
  );

  const byTargetScope = buildApprovalQueueSlice(unsortedPackets, {
    sortBy: 'targetScope',
  });
  assert.deepEqual(
    byTargetScope.map((packet) => packet.targetScope),
    [
      'apc-mcc/a-dispatch',
      'apc-mcc/m-leadership',
      'apc-mcc/z-registry',
    ],
  );
});

test('applies safe slice limits while preserving guardrail flags', () => {
  const limitedToOne = buildApprovalQueueSlice(unsortedPackets, {
    sortBy: 'companion',
    limit: 1,
  });
  assert.equal(limitedToOne.length, 1);
  assert.equal(limitedToOne[0]?.companion, 'HERMES');
  assert.equal(limitedToOne[0]?.requiresHumanApproval, true);
  assert.equal(limitedToOne[0]?.autoExecuted, false);
  assert.equal(limitedToOne[0]?.isSimulatedDemo, true);
  assert.equal(limitedToOne[0]?.connectionStatus, 'NOT_CONNECTED');

  assert.deepEqual(buildApprovalQueueSlice(unsortedPackets, { limit: 0 }), []);
  assert.deepEqual(buildApprovalQueueSlice(unsortedPackets, { limit: -5 }), []);
  assert.equal(buildApprovalQueueSlice(unsortedPackets, { limit: 50 }).length, 3);
});
