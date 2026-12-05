import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionSummary } from '../lib/ai/lhm/queue-companion-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionSummary([]), {
    rows: [],
    totalCompanions: 0,
    totalPackets: 0,
  });
});

test('sorts companions and summarizes safety separately from pending status without mutating input', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-comp-1601',
      companion: 'LHM',
      proposedAction: 'Leadership pilot draft summary',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-comp-1603',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch guardrail check',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      autoExecuted: true as unknown as false,
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-comp-1602',
        companion: 'LHM',
        proposedAction: 'Archived leadership review item',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      status: 'ARCHIVED',
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-comp-1604',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Simulated registry boundary check',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
      status: 'ARCHIVED',
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    },
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(summary, {
    rows: [
      {
        companion: 'HERMES',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 1,
      },
      {
        companion: 'LHM',
        totalCount: 2,
        safeDraftCount: 2,
        unsafeCount: 0,
        pendingReviewCount: 1,
      },
      {
        companion: 'MISSION_INTELLIGENCE',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 0,
      },
    ],
    totalCompanions: 3,
    totalPackets: 4,
  });
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion',
    companion: 'LHM',
    proposedAction: 'Safe leadership review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueCompanionSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
