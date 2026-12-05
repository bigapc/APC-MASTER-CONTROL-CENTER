import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueScopeCompanionSummary } from '../lib/ai/lhm/queue-scope-companion-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueScopeCompanionSummary([]), {
    rows: [],
    totalPairs: 0,
    totalPackets: 0,
  });
});

test('sorts scope-companion pairs and counts safety separately from pending status', () => {
  const safePendingLeadershipLhm = createDraftApprovalPacket({
    packetId: 'pkt-sc-1301',
    companion: 'LHM',
    proposedAction: 'Leadership pilot draft summary',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const safeArchivedLeadershipLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sc-1302',
      companion: 'LHM',
      proposedAction: 'Archived leadership review item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
  };
  const unsafePendingHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sc-1303',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch guardrail check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    autoExecuted: true as unknown as false,
  };
  const unsafeArchivedRegistryMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-sc-1304',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Simulated registry boundary check',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
    connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
  };
  const packets: readonly HumanApprovalPacket[] = [
    safePendingLeadershipLhm,
    unsafePendingHermes,
    safeArchivedLeadershipLhm,
    unsafeArchivedRegistryMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueScopeCompanionSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(summary, {
    rows: [
      {
        targetScope: 'apc-mcc/hermes-queue',
        companion: 'HERMES',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 1,
      },
      {
        targetScope: 'apc-mcc/knowledge-registry',
        companion: 'MISSION_INTELLIGENCE',
        totalCount: 1,
        safeDraftCount: 0,
        unsafeCount: 1,
        pendingReviewCount: 0,
      },
      {
        targetScope: 'apc-mcc/leadership-pilot',
        companion: 'LHM',
        totalCount: 2,
        safeDraftCount: 2,
        unsafeCount: 0,
        pendingReviewCount: 1,
      },
    ],
    totalPairs: 3,
    totalPackets: 4,
  });
});
