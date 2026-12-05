import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeModeGuardSummary } from '../lib/ai/lhm/queue-companion-scope-mode-guard-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeModeGuardSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and mode guard state', () => {
  const safeDemoHermes = createDraftApprovalPacket({
    packetId: 'pkt-csmg-3801',
    companion: 'HERMES',
    proposedAction: 'Simulated demo dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeDemoArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csmg-3802',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeDemoPendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-csmg-3803',
    companion: 'LHM',
    proposedAction: 'Second simulated pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeModeGuardSummary([
    safeDemoHermes,
    unsafeDemoArchivedLhm,
    safeDemoPendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isModeGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isModeGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then mode guard descending and preserves input order', () => {
  const unsafeNonDemoMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csmg-3804',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Non-demo boundary violation packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isSimulatedDemo: false,
  };
  const safeDemoMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-csmg-3805',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated demo registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeNonDemoMissionIntel,
    safeDemoMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeModeGuardSummary(packets);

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
      isModeGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isModeGuardActive: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-mode-guard',
    companion: 'LHM',
    proposedAction: 'Simulated leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueCompanionScopeModeGuardSummary([
    safePacket,
    unsafePacket,
  ]);

  assert.deepEqual(summary.rows, [
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isModeGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
  assert.equal(summary.totalPackets, 2);
});
