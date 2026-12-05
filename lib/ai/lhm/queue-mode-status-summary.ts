import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueModeStatusValueKey = HumanApprovalPacket['status'];

export interface QueueModeStatusSummaryRow {
  readonly isSimulatedDemo: boolean;
  readonly status: QueueModeStatusValueKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueModeStatusSummary {
  readonly rows: readonly QueueModeStatusSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueModeStatusTally {
  isSimulatedDemo: boolean;
  status: QueueModeStatusValueKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueModeStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueModeStatusSummary {
  const tally = new Map<string, QueueModeStatusTally>();

  for (const packet of packets) {
    const isSimulatedDemo = Boolean(packet.isSimulatedDemo);
    const status = packet.status;
    const key = JSON.stringify([isSimulatedDemo, status]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        isSimulatedDemo,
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

  const rows: QueueModeStatusSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byMode = Number(b.isSimulatedDemo) - Number(a.isSimulatedDemo);
      if (byMode !== 0) {
        return byMode;
      }
      return a.status.localeCompare(b.status);
    })
    .map((bucket) => ({
      isSimulatedDemo: bucket.isSimulatedDemo,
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
