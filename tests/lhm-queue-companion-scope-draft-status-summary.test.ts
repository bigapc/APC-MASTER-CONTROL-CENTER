import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeDraftStatusSummary } from '../lib/ai/lhm/queue-companion-scope-draft-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeDraftStatusSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and draft status', () => {
  const draftHermesPacket: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csds-3501',
      companion: 'HERMES',
      proposedAction: 'Draft dispatch packet',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'DRAFT',
  };
  const unsafeNonDraftArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csds-3502',
      companion: 'LHM',
      proposedAction: 'Archived simulated leadership item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeNonDraftPendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-csds-3503',
    companion: 'LHM',
    proposedAction: 'Pending human review leadership draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeDraftStatusSummary([
    draftHermesPacket,
    unsafeNonDraftArchivedLhm,
    safeNonDraftPendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isDraftStatus: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isDraftStatus: false,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then draft status descending and preserves input order', () => {
  const nonDraftMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csds-3504',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Rejected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    status: 'REJECTED',
  };
  const draftMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csds-3505',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Draft registry inspection',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    status: 'DRAFT',
  };
  const packets: readonly HumanApprovalPacket[] = [
    nonDraftMissionIntel,
    draftMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeDraftStatusSummary(packets);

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
      isDraftStatus: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isDraftStatus: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-draft-status',
    companion: 'LHM',
    proposedAction: 'Leadership draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionScopeDraftStatusSummary([
    safePacket,
    unsafePacket,
  ]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isDraftStatus: false,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
});
