import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeBindingOfferCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeBindingOfferScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeBindingOfferSummaryRow {
  readonly companion: QueueCompanionScopeBindingOfferCompanionKey;
  readonly targetScope: QueueCompanionScopeBindingOfferScopeKey;
  readonly isBindingOffer: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeBindingOfferSummary {
  readonly rows: readonly QueueCompanionScopeBindingOfferSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeBindingOfferTally {
  companion: QueueCompanionScopeBindingOfferCompanionKey;
  targetScope: QueueCompanionScopeBindingOfferScopeKey;
  isBindingOffer: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeBindingOfferSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeBindingOfferSummary {
  const tally = new Map<string, QueueCompanionScopeBindingOfferTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isBindingOffer = Boolean(packet.isBindingOffer);
    const key = JSON.stringify([companion, targetScope, isBindingOffer]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isBindingOffer,
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(key, bucket);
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

  const rows: QueueCompanionScopeBindingOfferSummaryRow[] = Array.from(
    tally.values(),
  )
    .sort((a, b) => {
      const byCompanion = a.companion.localeCompare(b.companion);
      if (byCompanion !== 0) {
        return byCompanion;
      }
      const byScope = a.targetScope.localeCompare(b.targetScope);
      if (byScope !== 0) {
        return byScope;
      }
      return Number(a.isBindingOffer) - Number(b.isBindingOffer);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isBindingOffer: bucket.isBindingOffer,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);

  return {
    rows,
    totalTriples: rows.length,
    totalPackets,
  };
}
