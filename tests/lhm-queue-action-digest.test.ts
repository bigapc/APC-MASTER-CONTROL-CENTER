import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueActionDigest } from '../lib/ai/lhm/queue-action-digest.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('builds a ready empty digest with no priority packet', () => {
  const digest = buildQueueActionDigest([]);

  assert.equal(digest.readiness.isQueueReadyForReview, true);
  assert.equal(digest.readiness.totalPendingHumanReview, 0);
  assert.equal(digest.readiness.audit.totalPackets, 0);
  assert.equal(digest.violations.totalInspectedPackets, 0);
  assert.equal(digest.violations.hasAnyViolations, false);
  assert.deepEqual(digest.priorityQueue, []);
  assert.equal(digest.topPriorityPacketId, null);
});

test('limits priority entries and reports the top packet without mutating input', () => {
  const packets: readonly HumanApprovalPacket[] = [
    {
      ...createDraftApprovalPacket({
        packetId: 'pkt-digest-1203',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Simulated registry guardrail test',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
      autoExecuted: true as unknown as false,
    },
    createDraftApprovalPacket({
      packetId: 'pkt-digest-1202',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch draft check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-digest-1201',
      companion: 'LHM',
      proposedAction: 'Leadership pilot draft review',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const digest = buildQueueActionDigest(packets, 2);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(digest.readiness.isQueueReadyForReview, false);
  assert.equal(digest.violations.safeDraftPacketCount, 2);
  assert.equal(digest.violations.unsafePacketCount, 1);
  assert.equal(digest.priorityQueue.length, 2);
  assert.equal(digest.priorityQueue[0]?.rank, 1);
  assert.equal(digest.topPriorityPacketId, 'pkt-digest-1203');
  assert.ok(digest.topPriorityPacketId !== null);
  assert.equal(digest.violations.hasAnyViolations, true);
  assert.equal(digest.violations.autoExecutedCount, 1);
});

test('supports a zero or negative priority limit without hiding the queue summaries', () => {
  const packet = createDraftApprovalPacket({
    packetId: 'pkt-digest-safe',
    companion: 'LHM',
    proposedAction: 'Safe leadership review',
    targetScope: 'leadership',
  });

  for (const limit of [0, -2]) {
    const digest = buildQueueActionDigest([packet], limit);

    assert.equal(digest.readiness.isQueueReadyForReview, true);
    assert.equal(digest.violations.safeDraftPacketCount, 1);
    assert.deepEqual(digest.priorityQueue, []);
    assert.equal(digest.topPriorityPacketId, null);
  }
});

test('ranks binding offers as unsafe in the digest priority queue', () => {
  const packet: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-digest-binding',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Binding registry action',
      targetScope: 'knowledge',
    }),
    isBindingOffer: true as unknown as false,
  };

  const digest = buildQueueActionDigest([packet]);

  assert.equal(digest.priorityQueue[0]?.isSafeDraftPacket, false);
  assert.equal(digest.violations.bindingOfferCount, 1);
  assert.equal(digest.readiness.isQueueReadyForReview, false);
});
