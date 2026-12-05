import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionModeKey = HumanApprovalPacket['companion'];

export interface QueueCompanionModeSummaryRow {
  readonly companion: QueueCompanionModeKey;
  readonly isSimulatedDemo: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionModeSummary {
  readonly rows: readonly QueueCompanionModeSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueCompanionModeTally {
  companion: QueueCompanionModeKey;
  isSimulatedDemo: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionModeSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionModeSummary {
  const tally = new Map<string, QueueCompanionModeTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const isSimulatedDemo = Boolean(packet.isSimulatedDemo);
    const key = `${companion}::${String(isSimulatedDemo)}`;

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        isSimulatedDemo,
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

  const rows: QueueCompanionModeSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byCompanion = a.companion.localeCompare(b.companion);
      if (byCompanion !== 0) {
        return byCompanion;
      }
      return Number(b.isSimulatedDemo) - Number(a.isSimulatedDemo);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      isSimulatedDemo: bucket.isSimulatedDemo,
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
