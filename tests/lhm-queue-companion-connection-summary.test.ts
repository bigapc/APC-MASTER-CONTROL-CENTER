import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionConnectionSummary } from '../lib/ai/lhm/queue-companion-connection-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionConnectionSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion and connection status', () => {
  const safeDisconnectedHermes = createDraftApprovalPacket({
    packetId: 'pkt-cc-2701',
    companion: 'HERMES',
    proposedAction: 'Disconnected simulated dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeDisconnectedArchivedHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cc-2702',
      companion: 'HERMES',
      proposedAction: 'Archived dispatch boundary item',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'ARCHIVED',
  };
  const safeDisconnectedLhm = createDraftApprovalPacket({
    packetId: 'pkt-cc-2703',
    companion: 'LHM',
    proposedAction: 'Disconnected leadership pilot draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionConnectionSummary([
    safeDisconnectedHermes,
    unsafeDisconnectedArchivedHermes,
    safeDisconnectedLhm,
  ]);

  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion then connection status without mutating input', () => {
  const unsafeConnectedMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-cc-2704',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Connected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    connectionStatus: 'CONNECTED',
  };
  const safeDisconnectedMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-cc-2705',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Disconnected registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeConnectedMissionIntel,
    safeDisconnectedMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionConnectionSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      companion: 'MISSION_INTELLIGENCE',
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});
