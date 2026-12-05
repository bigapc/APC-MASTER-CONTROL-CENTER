import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeBindingOfferSummary } from '../lib/ai/lhm/queue-companion-scope-binding-offer-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary for an empty queue', () => {
  assert.deepEqual(buildQueueCompanionScopeBindingOfferSummary([]), {
    rows: [],
    totalTriples: 0,
    totalPackets: 0,
  });
});

test('aggregates safety and pending counts per companion, target scope, and binding-offer state', () => {
  const safeHermesNonBinding = createDraftApprovalPacket({
    packetId: 'pkt-csbo-3601',
    companion: 'HERMES',
    proposedAction: 'Non-binding simulated dispatch draft',
    targetScope: 'apc-mcc/hermes-queue',
  });
  const unsafeNonBindingArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csbo-3602',
      companion: 'LHM',
      proposedAction: 'Archived simulated boundary item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const safeNonBindingPendingLhm = createDraftApprovalPacket({
    packetId: 'pkt-csbo-3603',
    companion: 'LHM',
    proposedAction: 'Second non-binding pending draft',
    targetScope: 'apc-mcc/leadership-pilot',
  });

  const summary = buildQueueCompanionScopeBindingOfferSummary([
    safeHermesNonBinding,
    unsafeNonBindingArchivedLhm,
    safeNonBindingPendingLhm,
  ]);

  assert.equal(summary.totalTriples, 2);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(summary.rows, [
    {
      companion: 'HERMES',
      targetScope: 'apc-mcc/hermes-queue',
      isBindingOffer: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'LHM',
      targetScope: 'apc-mcc/leadership-pilot',
      isBindingOffer: false,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts by companion, target scope, then binding-offer state ascending and preserves input order', () => {
  const unsafeBindingMissionIntel: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-csbo-3604',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Binding boundary violation packet',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    isBindingOffer: true,
  };
  const safeNonBindingMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-csbo-3605',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Non-binding registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const packets: readonly HumanApprovalPacket[] = [
    unsafeBindingMissionIntel,
    safeNonBindingMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueCompanionScopeBindingOfferSummary(packets);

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
      isBindingOffer: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      companion: 'MISSION_INTELLIGENCE',
      targetScope: 'apc-mcc/knowledge-registry',
      isBindingOffer: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-companion-scope-binding-offer',
    companion: 'LHM',
    proposedAction: 'Leadership review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const bindingPacket: HumanApprovalPacket = {
    ...safePacket,
    isBindingOffer: true,
  };

  const summary = buildQueueCompanionScopeBindingOfferSummary([
    safePacket,
    bindingPacket,
  ]);

  assert.deepEqual(
    summary.rows.map((row) => [
      row.isBindingOffer,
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
