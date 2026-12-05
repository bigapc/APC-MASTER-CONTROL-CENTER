import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueAutoExecSummaryRow {
  readonly autoExecuted: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueAutoExecSummary {
  readonly rows: readonly QueueAutoExecSummaryRow[];
  readonly totalStates: number;
  readonly totalPackets: number;
  readonly allHumanGated: boolean;
}

interface QueueAutoExecTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueAutoExecSummary(
  packets: readonly HumanApprovalPacket[],
): QueueAutoExecSummary {
  const tally = new Map<boolean, QueueAutoExecTally>();

  for (const packet of packets) {
    const autoExecuted = Boolean(packet.autoExecuted);
    let bucket = tally.get(autoExecuted);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(autoExecuted, bucket);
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

  const rows: QueueAutoExecSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([autoExecuted, bucket]) => ({
      autoExecuted,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);
  const allHumanGated = rows.every((row) => row.autoExecuted === false);

  return {
    rows,
    totalStates: rows.length,
    totalPackets,
    allHumanGated,
  };
}
