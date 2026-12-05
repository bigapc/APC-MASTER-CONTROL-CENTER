import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { filterPendingApprovalPackets } from '../lib/ai/lhm/approval-queue-filter.ts';

const packets = [
  createDraftApprovalPacket({
    packetId: 'pkt-lhm-001',
    companion: 'LHM',
    proposedAction: 'Draft leadership pilot review',
    targetScope: 'apc-mcc/leadership-pilot',
  }),
  createDraftApprovalPacket({
    packetId: 'pkt-hermes-001',
    companion: 'HERMES',
    proposedAction: 'Draft dispatch workflow preview',
    targetScope: 'apc-mcc/hermes-queue',
  }),
  createDraftApprovalPacket({
    packetId: 'pkt-mi-001',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Prepare reconciliation review',
    targetScope: 'apc-mcc/reconciliation-review',
  }),
];

test('filters pending packets by companion and case-insensitive target scope', () => {
  const matches = filterPendingApprovalPackets(packets, {
    companion: 'LHM',
    targetScope: ' LEADERSHIP ',
  });

  assert.deepEqual(matches.map((packet) => packet.packetId), ['pkt-lhm-001']);
});

test('searches packet ID, action, and target scope case-insensitively', () => {
  assert.deepEqual(
    filterPendingApprovalPackets(packets, { searchText: 'PKT-HERMES' }).map(
      (packet) => packet.packetId,
    ),
    ['pkt-hermes-001'],
  );
  assert.deepEqual(
    filterPendingApprovalPackets(packets, {
      searchText: 'DISPATCH WORKFLOW',
    }).map((packet) => packet.packetId),
    ['pkt-hermes-001'],
  );
  assert.deepEqual(
    filterPendingApprovalPackets(packets, {
      searchText: 'RECONCILIATION-REVIEW',
    }).map((packet) => packet.packetId),
    ['pkt-mi-001'],
  );
});

test('returns all pending packets with no criteria and excludes non-pending packets', () => {
  const nonPendingPacket = {
    ...packets[0]!,
    status: 'APPROVED' as unknown as 'PENDING_HUMAN_REVIEW',
  };

  assert.deepEqual(filterPendingApprovalPackets(packets), packets);
  assert.deepEqual(
    filterPendingApprovalPackets([...packets, nonPendingPacket]).map(
      (packet) => packet.packetId,
    ),
    packets.map((packet) => packet.packetId),
  );
});

test('combines criteria without mutating the input packets', () => {
  const snapshotBefore = packets.map((packet) => ({ ...packet }));

  const matches = filterPendingApprovalPackets(packets, {
    companion: 'LHM',
    targetScope: ' leadership-pilot ',
    searchText: 'PILOT REVIEW',
  });

  assert.equal(matches.length, 1);
  assert.equal(matches[0]?.packetId, 'pkt-lhm-001');
  assert.equal(matches[0]?.requiresHumanApproval, true);
  assert.equal(matches[0]?.autoExecuted, false);
  assert.equal(matches[0]?.isSimulatedDemo, true);
  assert.equal(matches[0]?.connectionStatus, 'NOT_CONNECTED');
  assert.deepEqual(packets, snapshotBefore);
});
