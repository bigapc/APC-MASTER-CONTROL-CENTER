import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueConnectionGuardSummary } from '../lib/ai/lhm/queue-connection-guard-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary with allDisconnected true', () => {
  assert.deepEqual(buildQueueConnectionGuardSummary([]), {
    rows: [],
    totalConnectionStates: 0,
    totalPackets: 0,
    allDisconnected: true,
  });
});

test('reports allDisconnected true when all packets remain disconnected', () => {
  const safeDisconnectedLhm = createDraftApprovalPacket({
    packetId: 'pkt-conn-2201',
    companion: 'LHM',
    proposedAction: 'Leadership pilot disconnected draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeDisconnectedArchivedHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-conn-2202',
      companion: 'HERMES',
      proposedAction: 'Archived dispatch boundary item',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'ARCHIVED',
  };

  const summary = buildQueueConnectionGuardSummary([
    safeDisconnectedLhm,
    unsafeDisconnectedArchivedHermes,
  ]);

  assert.equal(summary.totalConnectionStates, 1);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allDisconnected, true);
  assert.deepEqual(summary.rows, [
    {
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts connection states and preserves input order', () => {
  const safeDisconnectedMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-conn-2203',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry disconnected inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const connectedUnsafeHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-conn-2204',
      companion: 'HERMES',
      proposedAction: 'Connected boundary check item',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    connectionStatus: 'CONNECTED',
  };
  const packets: readonly HumanApprovalPacket[] = [
    connectedUnsafeHermes,
    safeDisconnectedMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueConnectionGuardSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalConnectionStates, 2);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allDisconnected, false);
  assert.deepEqual(
    summary.rows.map((row) => row.connectionStatus),
    ['CONNECTED', 'NOT_CONNECTED'],
  );
  assert.deepEqual(summary.rows, [
    {
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-connection-guard',
    companion: 'LHM',
    proposedAction: 'Safe disconnected review',
    targetScope: 'leadership',
  });
  const connectedPacket: HumanApprovalPacket = {
    ...safePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueConnectionGuardSummary([safePacket, connectedPacket]);

  assert.deepEqual(summary.rows, [
    {
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allDisconnected, false);
});
