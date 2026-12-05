import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueScopeConnectionSummary } from '../lib/ai/lhm/queue-scope-connection-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueScopeConnectionSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per target scope and connection status', () => {
  const safeDisconnectedHermes = createDraftApprovalPacket({
    packetId: 'pkt-sc-2801',
    companion: 'HERMES',
    proposedAction: 'Disconnected simulated dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeDisconnectedArchivedLeadership: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sc-2802',
      companion: 'LHM',
      proposedAction: 'Archived leadership boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeDisconnectedLeadership = createDraftApprovalPacket({
    packetId: 'pkt-sc-2803',
    companion: 'LHM',
    proposedAction: 'Disconnected leadership pilot draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueScopeConnectionSummary([
    safeDisconnectedHermes,
    unsafeDisconnectedArchivedLeadership,
    safeDisconnectedLeadership,
  ]);

  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/hermes-queue',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      targetScope: 'apc-mcc/leadership-pilot',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by target scope then connection status without mutating input', () => {
  const unsafeConnectedRegistry: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sc-2804',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Connected registry boundary check',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    connectionStatus: 'CONNECTED',
  };
  const safeDisconnectedRegistry = createDraftApprovalPacket({
    packetId: 'pkt-sc-2805',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Disconnected registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    safeDisconnectedRegistry,
    unsafeConnectedRegistry,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueScopeConnectionSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/knowledge-registry',
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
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
    packetId: 'pkt-duplicate-scope-connection',
    companion: 'LHM',
    proposedAction: 'Disconnected leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueScopeConnectionSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/leadership-pilot',
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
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
