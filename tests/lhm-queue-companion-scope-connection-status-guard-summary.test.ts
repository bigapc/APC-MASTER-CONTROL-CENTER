import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeConnectionStatusGuardSummary } from '../lib/ai/lhm/queue-companion-scope-connection-status-guard-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeConnectionStatusGuardSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and connection-status guard state', () => {
  const safeGuardedHermes = createDraftApprovalPacket({
    packetId: 'pkt-cscsg-3901',
    companion: 'HERMES',
    proposedAction: 'Guarded simulated dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeGuardedArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cscsg-3902',
      companion: 'LHM',
      proposedAction: 'Archived guarded boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeGuardedPendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-cscsg-3903',
    companion: 'LHM',
    proposedAction: 'Second guarded pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeConnectionStatusGuardSummary([
    safeGuardedHermes,
    unsafeGuardedArchivedLhm,
    safeGuardedPendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isConnectionStatusGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isConnectionStatusGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then connection-status guard descending and preserves input order', () => {
  const unsafeUnguardedMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cscsg-3904',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Unguarded boundary violation packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    connectionStatus: 'CONNECTED',
  };
  const safeGuardedMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-cscsg-3905',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Guarded registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeUnguardedMissionIntel,
    safeGuardedMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeConnectionStatusGuardSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isConnectionStatusGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isConnectionStatusGuardActive: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 2);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-connection-status-guard',
    companion: 'LHM',
    proposedAction: 'Disconnected leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const connectedPacket: HumanApprovalPacket = {
    ...safePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueCompanionScopeConnectionStatusGuardSummary([
    safePacket,
    connectedPacket,
  ]);

  assert.deepEqual(
    summary.rows.map((row) => [
      row.isConnectionStatusGuardActive,
      row.totalCount,
      row.safeDraftCount,
      row.unsafeCount,
    ]),
    [
      [true, 1, 1, 0],
      [false, 1, 0, 1],
    ],
  );
  assert.equal(summary.totalPackets, 2);
});
