import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeConnectionSummary } from '../lib/ai/lhm/queue-companion-scope-connection-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeConnectionSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and connection status', () => {
  const safeHermesDisconnected = createDraftApprovalPacket({
    packetId: 'pkt-csc-3201',
    companion: 'HERMES',
    proposedAction: 'Simulated disconnected dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeLhmDisconnectedArchived: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csc-3202',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeLhmDisconnectedPending = createDraftApprovalPacket({
    packetId: 'pkt-csc-3203',
    companion: 'LHM',
    proposedAction: 'Second disconnected pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeConnectionSummary([
    safeHermesDisconnected,
    unsafeLhmDisconnectedArchived,
    safeLhmDisconnectedPending,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, and connection status without mutating input', () => {
  const unsafeMissionIntelConnected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csc-3204',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Connected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    connectionStatus: 'CONNECTED',
  };
  const safeMissionIntelDisconnected = createDraftApprovalPacket({
    packetId: 'pkt-csc-3205',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Disconnected registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeMissionIntelConnected,
    safeMissionIntelDisconnected,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeConnectionSummary(packets);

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
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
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
    packetId: 'pkt-duplicate-companion-scope-connection',
    companion: 'LHM',
    proposedAction: 'Disconnected leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueCompanionScopeConnectionSummary([
    safePacket,
    unsafePacket,
  ]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
});
