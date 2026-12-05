import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionConnectionCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionConnectionStatusKey =
  HumanApprovalPacket['connectionStatus'];

export interface QueueCompanionConnectionSummaryRow {
  readonly companion: QueueCompanionConnectionCompanionKey;
  readonly connectionStatus: QueueCompanionConnectionStatusKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionConnectionSummary {
  readonly rows: readonly QueueCompanionConnectionSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueCompanionConnectionTally {
  companion: QueueCompanionConnectionCompanionKey;
  connectionStatus: QueueCompanionConnectionStatusKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionConnectionSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionConnectionSummary {
  const tally = new Map<string, QueueCompanionConnectionTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const connectionStatus = packet.connectionStatus;
    const key = JSON.stringify([companion, connectionStatus]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        connectionStatus,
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

  const rows: QueueCompanionConnectionSummaryRow[] = Array.from(
    tally.values(),
  )
    .sort((a, b) => {
      const byCompanion = a.companion.localeCompare(b.companion);
      if (byCompanion !== 0) {
        return byCompanion;
      }
      return a.connectionStatus.localeCompare(b.connectionStatus);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      connectionStatus: bucket.connectionStatus,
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
