import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildCompanionSafetyMatrix } from '../lib/ai/lhm/companion-safety-matrix.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns zero counts and marks empty queues safe for every companion', () => {
  assert.deepEqual(buildCompanionSafetyMatrix([]), {
    rows: [
      {
        companion: 'LHM',
        safeDraftCount: 0,
        unsafeCount: 0,
        totalCount: 0,
        pendingSafeDraftCount: 0,
        pendingUnsafeCount: 0,
        allSafe: true,
      },
      {
        companion: 'HERMES',
        safeDraftCount: 0,
        unsafeCount: 0,
        totalCount: 0,
        pendingSafeDraftCount: 0,
        pendingUnsafeCount: 0,
        allSafe: true,
      },
      {
        companion: 'MISSION_INTELLIGENCE',
        safeDraftCount: 0,
        unsafeCount: 0,
        totalCount: 0,
        pendingSafeDraftCount: 0,
        pendingUnsafeCount: 0,
        allSafe: true,
      },
    ],
    totalSafeDraftPackets: 0,
    totalUnsafePackets: 0,
    totalPackets: 0,
    allCompanionsSafe: true,
  });
});

test('counts safe, unsafe, and pending packets per companion and overall', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-matrix-901',
      companion: 'LHM',
      proposedAction: 'Leadership pilot draft review',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-matrix-902',
        companion: 'LHM',
        proposedAction: 'Archived leadership review item',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-matrix-903',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch guardrail test',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      autoExecuted: true as unknown as false,
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-matrix-904',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Simulated registry check',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
      status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    },
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const matrix = buildCompanionSafetyMatrix(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(
    matrix.rows.map((row) => row.companion),
    ['LHM', 'HERMES', 'MISSION_INTELLIGENCE'],
  );
  assert.equal(matrix.totalSafeDraftPackets, 2);
  assert.equal(matrix.totalUnsafePackets, 2);
  assert.equal(matrix.totalPackets, 4);
  assert.equal(matrix.allCompanionsSafe, false);

  const byCompanion = Object.fromEntries(
    matrix.rows.map((row) => [row.companion, row]),
  );

  assert.deepEqual(byCompanion.LHM, {
    companion: 'LHM',
    safeDraftCount: 2,
    unsafeCount: 0,
    totalCount: 2,
    pendingSafeDraftCount: 1,
    pendingUnsafeCount: 0,
    allSafe: true,
  });

  assert.deepEqual(byCompanion.HERMES, {
    companion: 'HERMES',
    safeDraftCount: 0,
    unsafeCount: 1,
    totalCount: 1,
    pendingSafeDraftCount: 0,
    pendingUnsafeCount: 1,
    allSafe: false,
  });

  assert.deepEqual(byCompanion.MISSION_INTELLIGENCE, {
    companion: 'MISSION_INTELLIGENCE',
    safeDraftCount: 0,
    unsafeCount: 1,
    totalCount: 1,
    pendingSafeDraftCount: 0,
    pendingUnsafeCount: 0,
    allSafe: false,
  });
});

test('inspects packets independently when packet IDs are duplicated', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate',
    companion: 'LHM',
    proposedAction: 'Safe draft',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const matrix = buildCompanionSafetyMatrix([safePacket, unsafePacket]);

  assert.equal(matrix.rows[0]?.safeDraftCount, 1);
  assert.equal(matrix.rows[0]?.unsafeCount, 1);
  assert.equal(matrix.totalSafeDraftPackets, 1);
  assert.equal(matrix.totalUnsafePackets, 1);
});
