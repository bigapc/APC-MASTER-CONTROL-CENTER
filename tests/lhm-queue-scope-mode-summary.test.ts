import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueScopeModeSummary } from '../lib/ai/lhm/queue-scope-mode-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueScopeModeSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per target scope and demo mode', () => {
  const safeDemoLeadership = createDraftApprovalPacket({
    packetId: 'pkt-sm-2401',
    companion: 'LHM',
    proposedAction: 'Leadership pilot simulated demo review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeDemoArchivedLeadership: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sm-2402',
      companion: 'LHM',
      proposedAction: 'Archived leadership demo item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeDemoHermes = createDraftApprovalPacket({
    packetId: 'pkt-sm-2403',
    companion: 'HERMES',
    proposedAction: 'Simulated dispatch draft check',
    targetScope: 'apc-mcc/hermes-queue',
  });

  const summary = buildQueueScopeModeSummary([
    safeDemoLeadership,
    unsafeDemoArchivedLeadership,
    safeDemoHermes,
  ]);

  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/hermes-queue',
      isSimulatedDemo: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      targetScope: 'apc-mcc/leadership-pilot',
      isSimulatedDemo: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by target scope then simulated mode and preserves input order', () => {
  const nonDemoUnsafeRegistry: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sm-2404',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Non-demo boundary check packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isSimulatedDemo: false,
  };
  const safeDemoRegistry = createDraftApprovalPacket({
    packetId: 'pkt-sm-2405',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    nonDemoUnsafeRegistry,
    safeDemoRegistry,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueScopeModeSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalPairs, 2);
  assert.equal(summary.totalPackets, 2);
  assert.deepEqual(summary.rows, [
    {
      targetScope: 'apc-mcc/knowledge-registry',
      isSimulatedDemo: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      targetScope: 'apc-mcc/knowledge-registry',
      isSimulatedDemo: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-scope-mode',
    companion: 'LHM',
    proposedAction: 'Safe simulated review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true,
  };

  const summary = buildQueueScopeModeSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      targetScope: 'leadership',
      isSimulatedDemo: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
