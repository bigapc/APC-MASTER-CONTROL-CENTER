import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeBindingOfferGuardSummary } from '../lib/ai/lhm/queue-companion-scope-binding-offer-guard-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeBindingOfferGuardSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and binding-offer guard state', () => {
  const safeNonBindingHermes = createDraftApprovalPacket({
    packetId: 'pkt-csbog-4101',
    companion: 'HERMES',
    proposedAction: 'Non-binding simulated draft packet',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeGuardedArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csbog-4102',
      companion: 'LHM',
      proposedAction: 'Archived non-binding boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeGuardedPendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-csbog-4103',
    companion: 'LHM',
    proposedAction: 'Second non-binding pending packet',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeBindingOfferGuardSummary([
    safeNonBindingHermes,
    unsafeGuardedArchivedLhm,
    safeGuardedPendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isBindingOfferGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isBindingOfferGuardActive: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then binding-offer guard descending and preserves input order', () => {
  const unsafeBindingMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csbog-4104',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Binding registry boundary check',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isBindingOffer: true,
  };
  const safeNonBindingMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-csbog-4105',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Non-binding registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeBindingMissionIntel,
    safeNonBindingMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeBindingOfferGuardSummary(packets);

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
      isBindingOfferGuardActive: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isBindingOfferGuardActive: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-binding-offer-guard',
    companion: 'LHM',
    proposedAction: 'Non-binding leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const bindingPacket: HumanApprovalPacket = {
    ...safePacket,
    isBindingOffer: true,
  };

  const summary = buildQueueCompanionScopeBindingOfferGuardSummary([
    safePacket,
    bindingPacket,
  ]);

  assert.deepEqual(
    summary.rows.map((row) => [
      row.isBindingOfferGuardActive,
      row.totalCount,
      row.safeDraftCount,
      row.unsafeCount,
    ]),
    [
      [true, 1, 1, 0],
      [false, 1, 0, 1],
    ],
  );
});
