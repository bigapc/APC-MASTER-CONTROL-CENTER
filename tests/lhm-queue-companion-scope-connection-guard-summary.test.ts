import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeConnectionGuardSummary } from '../lib/ai/lhm/queue-companion-scope-connection-guard-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeConnectionGuardSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and disconnected guard state', () => {
  const safeDisconnectedHermes = createDraftApprovalPacket({
    packetId: 'pkt-cscg-3401',
    companion: 'HERMES',
    proposedAction: 'Simulated disconnected dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeLhmDisconnectedArchived: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cscg-3402',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeLhmDisconnectedPending = createDraftApprovalPacket({
    packetId: 'pkt-cscg-3403',
    companion: 'LHM',
    proposedAction: 'Second disconnected pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeConnectionGuardSummary([
    safeDisconnectedHermes,
    unsafeLhmDisconnectedArchived,
    safeLhmDisconnectedPending,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isDisconnectedGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isDisconnectedGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then disconnected guard descending and preserves input order', () => {
  const unsafeMissionIntelConnected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cscg-3404',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Connected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    connectionStatus: 'CONNECTED',
  };
  const safeMissionIntelDisconnected = createDraftApprovalPacket({
    packetId: 'pkt-cscg-3405',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Disconnected registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeMissionIntelConnected,
    safeMissionIntelDisconnected,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeConnectionGuardSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(
    summary.rows.map((row) => [
      row.companion,
      row.targetScope,
      row.isDisconnectedGuardActive,
    ]),
    [
      ['MISSION_INTELLIGENCE', 'apc-mcc/knowledge-registry', true],
      ['MISSION_INTELLIGENCE', 'apc-mcc/knowledge-registry', false],
    ],
  );
  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isDisconnectedGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isDisconnectedGuardActive: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-connection-guard',
    companion: 'LHM',
    proposedAction: 'Disconnected leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const connectedPacket: HumanApprovalPacket = {
    ...safePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueCompanionScopeConnectionGuardSummary([
    safePacket,
    connectedPacket,
  ]);

  assert.deepEqual(
    summary.rows.map((row) => [
      row.isDisconnectedGuardActive,
      row.totalCount,
      row.safeDraftCount,
      row.unsafeCount,
    ]),
    [
      [true, 1, 1, 0],
      [false, 1, 0, 1],
    ],
  );
});
