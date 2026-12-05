import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { rankApprovalPacketsForReview } from '../lib/ai/lhm/queue-priority-ranker.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

describe('queue priority ranking', () => {
  it('returns an empty ranked array for an empty queue', () => {
    assert.deepEqual(rankApprovalPacketsForReview([]), []);
  });

  it('ranks unsafe packets first, then pending status, then packet ID', () => {
    const packets: readonly HumanApprovalPacket[] = [
      createDraftApprovalPacket({
        packetId: 'pkt-200',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch check',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      {
        ...createDraftApprovalPacket({
          packetId: 'pkt-900',
          companion: 'HERMES',
          proposedAction: 'Unsafe packet with higher ID',
          targetScope: 'apc-mcc/hermes-queue',
        }),
        autoExecuted: true as unknown as false,
      },
      {
        ...createDraftApprovalPacket({
          packetId: 'pkt-050',
          companion: 'MISSION_INTELLIGENCE',
          proposedAction: 'Archived registry snapshot',
          targetScope: 'apc-mcc/knowledge-registry',
        }),
        status: 'ARCHIVED' as unknown as 'PENDING_HUMAN_REVIEW',
      },
      createDraftApprovalPacket({
        packetId: 'pkt-100',
        companion: 'LHM',
        proposedAction: 'Leadership pilot draft',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      {
        ...createDraftApprovalPacket({
          packetId: 'pkt-300',
          companion: 'LHM',
          proposedAction: 'Unsafe packet with lower ID',
          targetScope: 'apc-mcc/leadership-pilot',
        }),
        isSimulatedDemo: false as unknown as true,
      },
    ];
    const originalOrderIds = packets.map((packet) => packet.packetId);

    const ranked = rankApprovalPacketsForReview(packets);

    assert.deepEqual(
      packets.map((packet) => packet.packetId),
      originalOrderIds,
    );
    assert.deepEqual(
      ranked.map((entry) => ({
        rank: entry.rank,
        packetId: entry.packet.packetId,
        isSafeDraftPacket: entry.isSafeDraftPacket,
        isPendingHumanReview: entry.isPendingHumanReview,
      })),
      [
        {
          rank: 1,
          packetId: 'pkt-300',
          isSafeDraftPacket: false,
          isPendingHumanReview: true,
        },
        {
          rank: 2,
          packetId: 'pkt-900',
          isSafeDraftPacket: false,
          isPendingHumanReview: true,
        },
        {
          rank: 3,
          packetId: 'pkt-100',
          isSafeDraftPacket: true,
          isPendingHumanReview: true,
        },
        {
          rank: 4,
          packetId: 'pkt-200',
          isSafeDraftPacket: true,
          isPendingHumanReview: true,
        },
        {
          rank: 5,
          packetId: 'pkt-050',
          isSafeDraftPacket: true,
          isPendingHumanReview: false,
        },
      ],
    );
  });

  it('ranks duplicate packet IDs according to each packet safety state', () => {
    const safePacket = createDraftApprovalPacket({
      packetId: 'duplicate-id',
      companion: 'LHM',
      proposedAction: 'Safe review',
      targetScope: 'leadership',
    });
    const unsafePacket: HumanApprovalPacket = {
      ...safePacket,
      autoExecuted: true as unknown as false,
    };

    const ranked = rankApprovalPacketsForReview([safePacket, unsafePacket]);

    assert.equal(ranked[0]?.packet.autoExecuted, true);
    assert.equal(ranked[0]?.isSafeDraftPacket, false);
    assert.equal(ranked[1]?.packet.autoExecuted, false);
    assert.equal(ranked[1]?.isSafeDraftPacket, true);
  });
});
