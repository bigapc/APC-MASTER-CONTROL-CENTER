import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueBindingOfferSummary } from '../lib/ai/lhm/queue-binding-offer-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary with allNonBinding true', () => {
  assert.deepEqual(buildQueueBindingOfferSummary([]), {
    rows: [],
    totalStates: 0,
    totalPackets: 0,
    allNonBinding: true,
  });
});

test('reports allNonBinding true when every packet remains non-binding', () => {
  const safeNonBindingLhm = createDraftApprovalPacket({
    packetId: 'pkt-offer-2001',
    companion: 'LHM',
    proposedAction: 'Leadership pilot non-binding draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeNonBindingArchivedHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-offer-2002',
      companion: 'HERMES',
      proposedAction: 'Archived dispatch boundary item',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'ARCHIVED',
  };

  const summary = buildQueueBindingOfferSummary([
    safeNonBindingLhm,
    unsafeNonBindingArchivedHermes,
  ]);

  assert.equal(summary.totalStates, 1);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allNonBinding, true);
  assert.deepEqual(summary.rows, [
    {
      isBindingOffer: false,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('sorts binding states and preserves input order', () => {
  const safeNonBindingMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-offer-2003',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry non-binding inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const unsafeBindingHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-offer-2004',
      companion: 'HERMES',
      proposedAction: 'Simulated binding offer guardrail check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    isBindingOffer: true,
  };
  const packets: readonly HumanApprovalPacket[] = [
    unsafeBindingHermes,
    safeNonBindingMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueBindingOfferSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalStates, 2);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allNonBinding, false);
  assert.deepEqual(
    summary.rows.map((row) => row.isBindingOffer),
    [false, true],
  );
  assert.deepEqual(summary.rows, [
    {
      isBindingOffer: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      isBindingOffer: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});

test('returns allNonBinding true when all packets are non-binding', () => {
  const packet = createDraftApprovalPacket({
    packetId: 'pkt-binding-safe',
    companion: 'LHM',
    proposedAction: 'Safe leadership review',
    targetScope: 'leadership',
  });

  const summary = buildQueueBindingOfferSummary([packet]);

  assert.equal(summary.allNonBinding, true);
  assert.deepEqual(summary.rows, [
    {
      isBindingOffer: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-binding',
    companion: 'LHM',
    proposedAction: 'Safe leadership review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    isBindingOffer: true,
  };

  const summary = buildQueueBindingOfferSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      isBindingOffer: false,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      isBindingOffer: true,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 1,
    },
  ]);
});
