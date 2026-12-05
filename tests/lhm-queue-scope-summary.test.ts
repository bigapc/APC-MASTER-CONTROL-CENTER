import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueScopeSummary } from '../lib/ai/lhm/queue-scope-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueScopeSummary([]), {
    rows: [],
    totalScopes: 0,
    totalPackets: 0,
  });
});

test('sorts target scopes and counts safety separately from pending status without mutating input', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-scope-1701',
      companion: 'LHM',
      proposedAction: 'Leadership pilot draft summary',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-1702',
        companion: 'LHM',
        proposedAction: 'Archived leadership review item',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      status: 'ARCHIVED',
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-1703',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch guardrail check',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      autoExecuted: true as unknown as false,
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-1704',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Simulated registry boundary check',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
      status: 'ARCHIVED',
      connectionStatus: 'CONNECTED',
    },
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueScopeSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalScopes, 3);
  assert.equal(summary.totalPackets, 4);
  assert.deepEqual(
    summary.rows.map((row) => row.targetScope),
    [
      'apc-mcc/hermes-queue',
      'apc-mcc/knowledge-registry',
      'apc-mcc/leadership-pilot',
    ],
  );
  assert.deepEqual(summary, {
    rows: [
      {
        targetScope: 'apc-mcc/hermes-queue',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 1,
      },
      {
        targetScope: 'apc-mcc/knowledge-registry',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 0,
      },
      {
        targetScope: 'apc-mcc/leadership-pilot',
        totalCount: 2,
        safeDraftCount: 2,
        unsafeCount: 0,
        pendingReviewCount: 1,
      },
    ],
    totalScopes: 3,
    totalPackets: 4,
  });
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-scope-summary',
    companion: 'LHM',
    proposedAction: 'Safe leadership review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueScopeSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      targetScope: 'leadership',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
