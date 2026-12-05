import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeDraftGuardSummary } from '../lib/ai/lhm/queue-companion-scope-draft-guard-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeDraftGuardSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, scope, and draft-guard state', () => {
  const safeDraftHermes = createDraftApprovalPacket({
    packetId: 'pkt-csdg-4001',
    companion: 'HERMES',
    proposedAction: 'Simulated draft dispatch packet',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csdg-4002',
      companion: 'LHM',
      proposedAction: 'Archived draft boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safePendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-csdg-4003',
    companion: 'LHM',
    proposedAction: 'Second draft pending packet',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeDraftGuardSummary([
    safeDraftHermes,
    unsafeArchivedLhm,
    safePendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isDraftGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isDraftGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('separates draft status from pending review and preserves input order', () => {
  const pendingReviewMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csdg-4004',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Queued for human review',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    draftStatus: 'PUBLISHED',
    autoExecuted: true,
  };
  const safeDraftMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-csdg-4005',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Draft registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    pendingReviewMissionIntel,
    safeDraftMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeDraftGuardSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isDraftGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isDraftGuardActive: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-draft-guard',
    companion: 'LHM',
    proposedAction: 'Pending leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionScopeDraftGuardSummary([
    safePacket,
    unsafePacket,
  ]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isDraftGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
