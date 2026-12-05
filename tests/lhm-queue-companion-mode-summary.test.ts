import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionModeSummary } from '../lib/ai/lhm/queue-companion-mode-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionModeSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion and demo mode', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-cm-2301',
      companion: 'LHM',
      proposedAction: 'Leadership pilot simulated demo review',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-cm-2302',
        companion: 'LHM',
        proposedAction: 'Archived leadership demo item',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      status: 'ARCHIVED',
    },
    createDraftApprovalPacket({
      packetId: 'pkt-cm-2303',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch draft check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
  ];

  const summary = buildQueueCompanionModeSummary(packets);

  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      isSimulatedDemo: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      isSimulatedDemo: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion then simulated mode and preserves input order', () => {
  const nonDemoUnsafeMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cm-2304',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Non-demo boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isSimulatedDemo: false,
  };
  const safeDemoMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-cm-2305',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    nonDemoUnsafeMissionIntel,
    safeDemoMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionModeSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      isSimulatedDemo: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      isSimulatedDemo: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-comp-mode',
    companion: 'LHM',
    proposedAction: 'Simulated leadership review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionModeSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      isSimulatedDemo: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
