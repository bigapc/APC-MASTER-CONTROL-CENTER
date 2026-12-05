import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionStatusSummary } from '../lib/ai/lhm/queue-companion-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionStatusSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion and status', () => {
  const packets: readonly HumanApprovalPacket[] = [
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-cs-2502',
        companion: 'HERMES',
        proposedAction: 'Archived dispatch boundary item',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      status: 'ARCHIVED',
    },
    createDraftApprovalPacket({
      packetId: 'pkt-cs-2501',
      companion: 'HERMES',
      proposedAction: 'Pending simulated dispatch draft',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-cs-2503',
      companion: 'LHM',
      proposedAction: 'Pending leadership pilot draft',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 3);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      status: 'ARCHIVED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
    {
      companion: 'HERMES',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion then status and preserves input order', () => {
  const unsafeRejectedMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cs-2504',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Rejected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    status: 'REJECTED',
  };
  const safePendingMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-cs-2505',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Pending registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeRejectedMissionIntel,
    safePendingMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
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
    packetId: 'pkt-duplicate-companion-status',
    companion: 'LHM',
    proposedAction: 'Pending leadership review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionStatusSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
