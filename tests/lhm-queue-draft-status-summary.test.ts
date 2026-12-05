import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueDraftStatusSummary } from '../lib/ai/lhm/queue-draft-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary with allDrafts true', () => {
  assert.deepEqual(buildQueueDraftStatusSummary([]), {
    rows: [],
    totalDraftStatuses: 0,
    totalPackets: 0,
    allDrafts: true,
  });
});

test('reports allDrafts true when all packets remain in DRAFT status', () => {
  const safeDraftLhm = createDraftApprovalPacket({
    packetId: 'pkt-draft-2101',
    companion: 'LHM',
    proposedAction: 'Leadership pilot draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeDraftArchivedHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-draft-2102',
      companion: 'HERMES',
      proposedAction: 'Archived dispatch boundary item',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'ARCHIVED',
  };

  const summary = buildQueueDraftStatusSummary([
    safeDraftLhm,
    unsafeDraftArchivedHermes,
  ]);

  assert.equal(summary.totalDraftStatuses, 1);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allDrafts, true);
  assert.deepEqual(summary.rows, [
    {
      draftStatus: 'DRAFT',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts draft statuses and preserves input order', () => {
  const safeDraftMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-draft-2103',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry draft inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const nonDraftArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-draft-2104',
      companion: 'LHM',
      proposedAction: 'Non-draft boundary check item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    draftStatus: 'FINALIZED',
    status: 'ARCHIVED',
  };
  const packets: readonly HumanApprovalPacket[] = [
    nonDraftArchivedLhm,
    safeDraftMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueDraftStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalDraftStatuses, 2);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allDrafts, false);
  assert.deepEqual(
    summary.rows.map((row) => row.draftStatus),
    ['DRAFT', 'FINALIZED'],
  );
  assert.deepEqual(summary, {
    rows: [
      {
        draftStatus: 'DRAFT',
        totalCount: 1,
        safeDraftCount: 1,
        unsafeCount: 0,
        pendingReviewCount: 1,
      },
      {
        draftStatus: 'FINALIZED',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 0,
      },
    ],
    totalDraftStatuses: 2,
    totalPackets: 2,
    allDrafts: false,
  });
});

test('returns allDrafts true when every packet remains a draft', () => {
  const packet = createDraftApprovalPacket({
    packetId: 'pkt-draft-status-safe',
    companion: 'LHM',
    proposedAction: 'Draft leadership review',
    targetScope: 'leadership',
  });

  const summary = buildQueueDraftStatusSummary([packet]);

  assert.equal(summary.allDrafts, true);
  assert.deepEqual(summary.rows, [
    {
      draftStatus: 'DRAFT',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});
