import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildScopeSafetyMatrix } from '../lib/ai/lhm/scope-safety-matrix.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns no rows and considers an empty queue safe', () => {
  assert.deepEqual(buildScopeSafetyMatrix([]), {
    rows: [],
    totalSafeDraftPackets: 0,
    totalUnsafePackets: 0,
    totalPackets: 0,
    allScopesSafe: true,
  });
});

test('sorts target scopes and counts safety and pending tiers without mutating input', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-scope-matrix-1001',
      companion: 'LHM',
      proposedAction: 'Leadership pilot draft review',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-matrix-1002',
        companion: 'LHM',
        proposedAction: 'Archived leadership review item',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-matrix-1003',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch guardrail test',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      autoExecuted: true as unknown as false,
    },
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-scope-matrix-1004',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Simulated registry boundary check',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
      status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    },
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const matrix = buildScopeSafetyMatrix(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(
    matrix.rows.map((row) => row.targetScope),
    [
      'apc-mcc/hermes-queue',
      'apc-mcc/knowledge-registry',
      'apc-mcc/leadership-pilot',
    ],
  );
  assert.equal(matrix.totalSafeDraftPackets, 2);
  assert.equal(matrix.totalUnsafePackets, 2);
  assert.equal(matrix.totalPackets, 4);
  assert.equal(matrix.allScopesSafe, false);

  const byScope = Object.fromEntries(
    matrix.rows.map((row) => [row.targetScope, row]),
  );

  assert.deepEqual(byScope['apc-mcc/hermes-queue'], {
    targetScope: 'apc-mcc/hermes-queue',
    safeDraftCount: 0,
    unsafeCount: 1,
    totalCount: 1,
    pendingSafeDraftCount: 0,
    pendingUnsafeCount: 1,
    allSafe: false,
  });

  assert.deepEqual(byScope['apc-mcc/knowledge-registry'], {
    targetScope: 'apc-mcc/knowledge-registry',
    safeDraftCount: 0,
    unsafeCount: 1,
    totalCount: 1,
    pendingSafeDraftCount: 0,
    pendingUnsafeCount: 0,
    allSafe: false,
  });

  assert.deepEqual(byScope['apc-mcc/leadership-pilot'], {
    targetScope: 'apc-mcc/leadership-pilot',
    safeDraftCount: 2,
    unsafeCount: 0,
    totalCount: 2,
    pendingSafeDraftCount: 1,
    pendingUnsafeCount: 0,
    allSafe: true,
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

  const matrix = buildScopeSafetyMatrix([safePacket, unsafePacket]);

  assert.equal(matrix.rows[0]?.safeDraftCount, 1);
  assert.equal(matrix.rows[0]?.unsafeCount, 1);
  assert.equal(matrix.totalSafeDraftPackets, 1);
  assert.equal(matrix.totalUnsafePackets, 1);
});
