import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueModeStatusSummary } from '../lib/ai/lhm/queue-mode-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueModeStatusSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per simulated mode and status', () => {
  const safeDemoPending = createDraftApprovalPacket({
    packetId: 'pkt-ms-2901',
    companion: 'HERMES',
    proposedAction: 'Simulated pending dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeDemoArchived: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-ms-2902',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeDemoPendingSecond = createDraftApprovalPacket({
    packetId: 'pkt-ms-2903',
    companion: 'LHM',
    proposedAction: 'Second simulated pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueModeStatusSummary([
    safeDemoPending,
    unsafeDemoArchived,
    safeDemoPendingSecond,
  ]);

  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      status: 'ARCHIVED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
    {
      isSimulatedDemo: true,
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 2,
      safeDraftCount: 2,
      unsafeCount: 0,
      pendingReviewCount: 2,
    },
  ]);
});

test('sorts by simulated mode descending then status and preserves input order', () => {
  const unsafeNonDemoRejected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-ms-2904',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Non-demo rejected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isSimulatedDemo: false,
    status: 'REJECTED',
  };
  const safeDemoPending = createDraftApprovalPacket({
    packetId: 'pkt-ms-2905',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated pending registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeNonDemoRejected,
    safeDemoPending,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueModeStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      isSimulatedDemo: false,
      status: 'REJECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-mode-status',
    companion: 'LHM',
    proposedAction: 'Pending simulated review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueModeStatusSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
