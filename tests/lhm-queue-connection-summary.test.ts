import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueConnectionSummary } from '../lib/ai/lhm/queue-connection-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary with allDisconnected true', () => {
  assert.deepEqual(buildQueueConnectionSummary([]), {
    rows: [],
    totalConnectionStatuses: 0,
    totalPackets: 0,
    allDisconnected: true,
  });
});

test('reports allDisconnected true when all packets remain disconnected', () => {
  const safeNotConnected = createDraftApprovalPacket({
    packetId: 'pkt-conn-1501',
    companion: 'LHM',
    proposedAction: 'Leadership pilot draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeNotConnected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-conn-1502',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch guardrail check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueConnectionSummary([
    safeNotConnected,
    unsafeNotConnected,
  ]);

  assert.deepEqual(summary, {
    rows: [{
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
    }],
    totalConnectionStatuses: 1,
    totalPackets: 2,
    allDisconnected: true,
  });
});

test('sorts connection statuses and preserves input order', () => {
  const safeNotConnected = createDraftApprovalPacket({
    packetId: 'pkt-conn-1503',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const unsafeConnected: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-conn-1504',
      companion: 'HERMES',
      proposedAction: 'Simulated connected boundary test',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    connectionStatus: 'CONNECTED',
  };
  const packets: readonly HumanApprovalPacket[] = [
    unsafeConnected,
    safeNotConnected,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueConnectionSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalConnectionStatuses, 2);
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
    },
    {
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const disconnectedSafePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-connection',
    companion: 'LHM',
    proposedAction: 'Safe disconnected review',
    targetScope: 'leadership',
  });
  const connectedUnsafePacket: HumanApprovalPacket = {
    ...disconnectedSafePacket,
    connectionStatus: 'CONNECTED',
  };

  const summary = buildQueueConnectionSummary([
    disconnectedSafePacket,
    connectedUnsafePacket,
  ]);

  assert.deepEqual(summary.rows, [
    {
      connectionStatus: 'CONNECTED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
    },
    {
      connectionStatus: 'NOT_CONNECTED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allDisconnected, false);
});
