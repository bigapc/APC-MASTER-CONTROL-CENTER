import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionStatusCompanionKey = HumanApprovalPacket['companion'];
export type QueueCompanionStatusValueKey = HumanApprovalPacket['status'];

export interface QueueCompanionStatusSummaryRow {
  readonly companion: QueueCompanionStatusCompanionKey;
  readonly status: QueueCompanionStatusValueKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionStatusSummary {
  readonly rows: readonly QueueCompanionStatusSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueCompanionStatusTally {
  companion: QueueCompanionStatusCompanionKey;
  status: QueueCompanionStatusValueKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionStatusSummary {
  const tally = new Map<string, QueueCompanionStatusTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const status = packet.status;
    const key = JSON.stringify([companion, status]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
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

  const rows: QueueCompanionStatusSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byCompanion = a.companion.localeCompare(b.companion);
      if (byCompanion !== 0) {
        return byCompanion;
      }
      return a.status.localeCompare(b.status);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      status: bucket.status,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);

  return {
    rows,
    totalPairs: rows.length,
    totalPackets,
  };
}
