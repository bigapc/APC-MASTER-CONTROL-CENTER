import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildApprovalQueueAuditSnapshot } from '../lib/ai/lhm/approval-queue-audit.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('aggregates safe and unsafe packet counts and companion summaries', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-lhm-safe',
    companion: 'LHM',
    proposedAction: 'Draft a review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-mi-unsafe',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Prepare a simulated audit',
      targetScope: 'audit',
    }),
    autoExecuted: true as unknown as false,
  };

  const snapshot = buildApprovalQueueAuditSnapshot([
    safePacket,
    unsafePacket,
  ]);

  assert.equal(snapshot.totalPackets, 2);
  assert.equal(snapshot.safeDraftPacketCount, 1);
  assert.deepEqual(snapshot.unsafePacketIds, ['pkt-mi-unsafe']);
  assert.equal(snapshot.allPacketsSafe, false);
  assert.equal(snapshot.companionSummaries.length, 3);
  assert.equal(
    snapshot.companionSummaries.find(
      (summary) => summary.companion === 'MISSION_INTELLIGENCE',
    )?.noneAutoExecuted,
    false,
  );
});

test('marks a valid draft queue safe and summarizes all companions', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-lhm-201',
      companion: 'LHM',
      proposedAction: 'Draft leadership pilot review summary',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-hermes-202',
      companion: 'HERMES',
      proposedAction: 'Prepare dispatch workflow preview',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-mi-203',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Audit knowledge registry entries',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
  ];

  const snapshot = buildApprovalQueueAuditSnapshot(packets);

  assert.equal(snapshot.totalPackets, 3);
  assert.equal(snapshot.safeDraftPacketCount, 3);
  assert.deepEqual(snapshot.unsafePacketIds, []);
  assert.equal(snapshot.allPacketsSafe, true);

  for (const summary of snapshot.companionSummaries) {
    assert.equal(summary.pendingCount, 1);
    assert.equal(summary.allRequireHumanApproval, true);
    assert.equal(summary.noneAutoExecuted, true);
    assert.equal(summary.allSimulatedDemo, true);
    assert.equal(summary.allNotConnected, true);
  }
});

test('treats an empty queue as safe and returns summaries for all companions', () => {
  const snapshot = buildApprovalQueueAuditSnapshot([]);

  assert.equal(snapshot.totalPackets, 0);
  assert.equal(snapshot.safeDraftPacketCount, 0);
  assert.deepEqual(snapshot.unsafePacketIds, []);
  assert.equal(snapshot.allPacketsSafe, true);
  assert.deepEqual(
    snapshot.companionSummaries.map((summary) => summary.companion),
    ['LHM', 'HERMES', 'MISSION_INTELLIGENCE'],
  );
});

test('inspects duplicate packet IDs independently in the audit', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-audit',
    companion: 'LHM',
    proposedAction: 'Safe draft',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const snapshot = buildApprovalQueueAuditSnapshot([safePacket, unsafePacket]);

  assert.equal(snapshot.safeDraftPacketCount, 1);
  assert.deepEqual(snapshot.unsafePacketIds, ['pkt-duplicate-audit']);
  assert.equal(snapshot.allPacketsSafe, false);
});
