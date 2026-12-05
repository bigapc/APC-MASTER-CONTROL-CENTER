import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeBindingOfferGuardCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeBindingOfferGuardScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeBindingOfferGuardSummaryRow {
  readonly companion: QueueCompanionScopeBindingOfferGuardCompanionKey;
  readonly targetScope: QueueCompanionScopeBindingOfferGuardScopeKey;
  readonly isBindingOfferGuardActive: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeBindingOfferGuardSummary {
  readonly rows: readonly QueueCompanionScopeBindingOfferGuardSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeBindingOfferGuardTally {
  companion: QueueCompanionScopeBindingOfferGuardCompanionKey;
  targetScope: QueueCompanionScopeBindingOfferGuardScopeKey;
  isBindingOfferGuardActive: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeBindingOfferGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeBindingOfferGuardSummary {
  const tally = new Map<string, QueueCompanionScopeBindingOfferGuardTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isBindingOfferGuardActive = packet.isBindingOffer === false;
    const key = JSON.stringify([
      companion,
      targetScope,
      isBindingOfferGuardActive,
    ]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isBindingOfferGuardActive,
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

  const rows: QueueCompanionScopeBindingOfferGuardSummaryRow[] = Array.from(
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
      return (
        Number(b.isBindingOfferGuardActive) -
        Number(a.isBindingOfferGuardActive)
      );
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isBindingOfferGuardActive: bucket.isBindingOfferGuardActive,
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
