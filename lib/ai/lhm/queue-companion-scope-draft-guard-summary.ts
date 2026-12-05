import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeDraftGuardCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeDraftGuardScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeDraftGuardSummaryRow {
  readonly companion: QueueCompanionScopeDraftGuardCompanionKey;
  readonly targetScope: QueueCompanionScopeDraftGuardScopeKey;
  readonly isDraftGuardActive: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeDraftGuardSummary {
  readonly rows: readonly QueueCompanionScopeDraftGuardSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeDraftGuardTally {
  companion: QueueCompanionScopeDraftGuardCompanionKey;
  targetScope: QueueCompanionScopeDraftGuardScopeKey;
  isDraftGuardActive: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeDraftGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeDraftGuardSummary {
  const tally = new Map<string, QueueCompanionScopeDraftGuardTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isDraftGuardActive = packet.draftStatus === 'DRAFT';
    const key = JSON.stringify([companion, targetScope, isDraftGuardActive]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isDraftGuardActive,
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

  const rows: QueueCompanionScopeDraftGuardSummaryRow[] = Array.from(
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
      return Number(b.isDraftGuardActive) - Number(a.isDraftGuardActive);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isDraftGuardActive: bucket.isDraftGuardActive,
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
