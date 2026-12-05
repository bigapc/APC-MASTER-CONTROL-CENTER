import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeAutoExecSummary } from '../lib/ai/lhm/queue-companion-scope-auto-exec-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeAutoExecSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and auto-execution state', () => {
  const safeManualHermes = createDraftApprovalPacket({
    packetId: 'pkt-csae-3701',
    companion: 'HERMES',
    proposedAction: 'Simulated manual dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeManualArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csae-3702',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeManualPendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-csae-3703',
    companion: 'LHM',
    proposedAction: 'Second manual pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeAutoExecSummary([
    safeManualHermes,
    unsafeManualArchivedLhm,
    safeManualPendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      autoExecuted: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      autoExecuted: false,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then auto-execution ascending without mutating input', () => {
  const unsafeAutoExecMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csae-3704',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Auto-executed boundary violation packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    autoExecuted: true,
  };
  const safeManualMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-csae-3705',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Manual registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeAutoExecMissionIntel,
    safeManualMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeAutoExecSummary(packets);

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
      autoExecuted: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      autoExecuted: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-auto-exec',
    companion: 'LHM',
    proposedAction: 'Human-gated leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const autoExecutedPacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionScopeAutoExecSummary([
    safePacket,
    autoExecutedPacket,
  ]);

  assert.deepEqual(
    summary.rows.map((row) => [
      row.autoExecuted,
      row.totalCount,
      row.safeDraftCount,
      row.unsafeCount,
    ]),
    [
      [false, 1, 1, 0],
      [true, 1, 0, 1],
    ],
  );
  assert.equal(summary.totalPackets, 2);
});
