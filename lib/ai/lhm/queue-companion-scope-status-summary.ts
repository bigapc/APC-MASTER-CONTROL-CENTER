import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeStatusCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeStatusScopeKey =
  HumanApprovalPacket['targetScope'];
export type QueueCompanionScopeStatusValueKey = HumanApprovalPacket['status'];

export interface QueueCompanionScopeStatusSummaryRow {
  readonly companion: QueueCompanionScopeStatusCompanionKey;
  readonly targetScope: QueueCompanionScopeStatusScopeKey;
  readonly status: QueueCompanionScopeStatusValueKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeStatusSummary {
  readonly rows: readonly QueueCompanionScopeStatusSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeStatusTally {
  companion: QueueCompanionScopeStatusCompanionKey;
  targetScope: QueueCompanionScopeStatusScopeKey;
  status: QueueCompanionScopeStatusValueKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeStatusSummary {
  const tally = new Map<string, QueueCompanionScopeStatusTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const status = packet.status;
    const key = JSON.stringify([companion, targetScope, status]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        status,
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

  const rows: QueueCompanionScopeStatusSummaryRow[] = Array.from(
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
      return a.status.localeCompare(b.status);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      status: bucket.status,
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
