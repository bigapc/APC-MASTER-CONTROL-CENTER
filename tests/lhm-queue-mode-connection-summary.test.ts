import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueModeConnectionSummary } from '../lib/ai/lhm/queue-mode-connection-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueModeConnectionSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per simulated mode and connection status', () => {
  const safeDemoDisconnectedHermes = createDraftApprovalPacket({
    packetId: 'pkt-mc-3001',
    companion: 'HERMES',
    proposedAction: 'Simulated disconnected dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeDemoDisconnectedArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-mc-3002',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeDemoDisconnectedSecondLhm = createDraftApprovalPacket({
    packetId: 'pkt-mc-3003',
    companion: 'LHM',
    proposedAction: 'Second simulated disconnected draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueModeConnectionSummary([
    safeDemoDisconnectedHermes,
    unsafeDemoDisconnectedArchivedLhm,
    safeDemoDisconnectedSecondLhm,
  ]);

  assert.equal(summary.totalPairs, 1);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 3,
      safeDraftCount: 2,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});

test('sorts by simulated mode descending then connection status and preserves input order', () => {
  const unsafeNonDemoConnected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-mc-3004',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Non-demo connected boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isSimulatedDemo: false,
    connectionStatus: 'CONNECTED',
  };
  const safeDemoDisconnected = createDraftApprovalPacket({
    packetId: 'pkt-mc-3005',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated disconnected registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeNonDemoConnected,
    safeDemoDisconnected,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueModeConnectionSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      isSimulatedDemo: false,
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-mode-connection',
    companion: 'LHM',
    proposedAction: 'Disconnected simulated review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueModeConnectionSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
    {
      isSimulatedDemo: true,
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
});
