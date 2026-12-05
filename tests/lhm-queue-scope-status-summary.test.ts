import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueScopeStatusSummary } from '../lib/ai/lhm/queue-scope-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueScopeStatusSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per target scope and status', () => {
  const safePendingHermes = createDraftApprovalPacket({
    packetId: 'pkt-ss-2601',
    companion: 'HERMES',
    proposedAction: 'Pending simulated dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeArchivedLeadership: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-ss-2602',
      companion: 'LHM',
      proposedAction: 'Archived leadership boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safePendingLeadership = createDraftApprovalPacket({
    packetId: 'pkt-ss-2603',
    companion: 'LHM',
    proposedAction: 'Pending leadership pilot draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueScopeStatusSummary([
    safePendingHermes,
    unsafeArchivedLeadership,
    safePendingLeadership,
  ]);

  assert.equal(summary.totalPairs, 3);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/hermes-queue',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      targetScope: 'apc-mcc/leadership-pilot',
      status: 'ARCHIVED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
    {
      targetScope: 'apc-mcc/leadership-pilot',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by target scope then status and preserves input order', () => {
  const unsafeRejectedRegistry: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-ss-2604',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Rejected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    status: 'REJECTED',
  };
  const safePendingRegistry = createDraftApprovalPacket({
    packetId: 'pkt-ss-2605',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Pending registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeRejectedRegistry,
    safePendingRegistry,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueScopeStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/knowledge-registry',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      targetScope: 'apc-mcc/knowledge-registry',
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
    packetId: 'pkt-duplicate-scope-status',
    companion: 'LHM',
    proposedAction: 'Pending leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueScopeStatusSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/leadership-pilot',
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
