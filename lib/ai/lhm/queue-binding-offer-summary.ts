import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueBindingOfferSummaryRow {
  readonly isBindingOffer: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueBindingOfferSummary {
  readonly rows: readonly QueueBindingOfferSummaryRow[];
  readonly totalStates: number;
  readonly totalPackets: number;
  readonly allNonBinding: boolean;
}

interface QueueBindingOfferTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueBindingOfferSummary(
  packets: readonly HumanApprovalPacket[],
): QueueBindingOfferSummary {
  const tally = new Map<boolean, QueueBindingOfferTally>();

  for (const packet of packets) {
    const isBindingOffer = Boolean(packet.isBindingOffer);
    let bucket = tally.get(isBindingOffer);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(isBindingOffer, bucket);
    }

    const inspection = inspectApprovalPacket([packet], packet.packetId);
    bucket.totalCount += 1;
    if (inspection.isSafeDraftPacket) {
      bucket.safeDraftCount += 1;
    } else {
      bucket.unsafeCount += 1;
    }
    if (packet.status === 'PENDING_HUMAN_REVIEW') {
      bucket.pendingReviewCount += 1;
    }
  }

  const rows: QueueBindingOfferSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([isBindingOffer, bucket]) => ({
      isBindingOffer,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);
  const allNonBinding = rows.every((row) => !row.isBindingOffer);

  return {
    rows,
    totalStates: rows.length,
    totalPackets,
    allNonBinding,
  };
}
