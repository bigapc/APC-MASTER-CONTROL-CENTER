import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeDraftStatusCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeDraftStatusScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeDraftStatusSummaryRow {
  readonly companion: QueueCompanionScopeDraftStatusCompanionKey;
  readonly targetScope: QueueCompanionScopeDraftStatusScopeKey;
  readonly isDraftStatus: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeDraftStatusSummary {
  readonly rows: readonly QueueCompanionScopeDraftStatusSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeDraftStatusTally {
  companion: QueueCompanionScopeDraftStatusCompanionKey;
  targetScope: QueueCompanionScopeDraftStatusScopeKey;
  isDraftStatus: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeDraftStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeDraftStatusSummary {
  const tally = new Map<string, QueueCompanionScopeDraftStatusTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isDraftStatus = packet.status === 'DRAFT';
    const key = JSON.stringify([companion, targetScope, isDraftStatus]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isDraftStatus,
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(key, bucket);
    }

    const inspection = inspectApprovalPacket([packet], packet.packetId);
    const isSafeDraftPacket =
      packet.status === 'PENDING_HUMAN_REVIEW' &&
      inspection.isSafeDraftPacket;
    bucket.totalCount += 1;
    if (isSafeDraftPacket) {
      bucket.safeDraftCount += 1;
    } else {
      bucket.unsafeCount += 1;
    }
    if (packet.status === 'PENDING_HUMAN_REVIEW') {
      bucket.pendingReviewCount += 1;
    }
  }

  const rows: QueueCompanionScopeDraftStatusSummaryRow[] = Array.from(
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
      return Number(b.isDraftStatus) - Number(a.isDraftStatus);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isDraftStatus: bucket.isDraftStatus,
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
