import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeStatusSummary } from '../lib/ai/lhm/queue-companion-scope-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeStatusSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and status', () => {
  const safeHermesPending = createDraftApprovalPacket({
    packetId: 'pkt-css-3101',
    companion: 'HERMES',
    proposedAction: 'Simulated pending dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeLhmArchived: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-css-3102',
      companion: 'LHM',
      proposedAction: 'Archived leadership boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeLhmPending = createDraftApprovalPacket({
    packetId: 'pkt-css-3103',
    companion: 'LHM',
    proposedAction: 'Second leadership pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeStatusSummary([
    safeHermesPending,
    unsafeLhmArchived,
    safeLhmPending,
  ]);

  assert.equal(summary.totalTriples, 3);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      status: 'ARCHIVED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, and status without mutating input', () => {
  const unsafeMissionIntelRejected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-css-3104',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Rejected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    status: 'REJECTED',
  };
  const safeMissionIntelPending = createDraftApprovalPacket({
    packetId: 'pkt-css-3105',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated pending registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeMissionIntelRejected,
    safeMissionIntelPending,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      status: 'REJECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
  ]);
  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 2);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-status',
    companion: 'LHM',
    proposedAction: 'Pending leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionScopeStatusSummary([
    safePacket,
    unsafePacket,
  ]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
});
