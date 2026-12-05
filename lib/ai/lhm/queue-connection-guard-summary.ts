import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueConnectionGuardKey = HumanApprovalPacket['connectionStatus'];

export interface QueueConnectionGuardSummaryRow {
  readonly connectionStatus: QueueConnectionGuardKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueConnectionGuardSummary {
  readonly rows: readonly QueueConnectionGuardSummaryRow[];
  readonly totalConnectionStates: number;
  readonly totalPackets: number;
  readonly allDisconnected: boolean;
}

interface QueueConnectionGuardTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueConnectionGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueConnectionGuardSummary {
  const tally = new Map<QueueConnectionGuardKey, QueueConnectionGuardTally>();

  for (const packet of packets) {
    let bucket = tally.get(packet.connectionStatus);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(packet.connectionStatus, bucket);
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

  const rows: QueueConnectionGuardSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([connectionStatus, bucket]) => ({
      connectionStatus,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);
  const allDisconnected = rows.every(
    (row) => row.connectionStatus === 'NOT_CONNECTED',
  );

  return {
    rows,
    totalConnectionStates: rows.length,
    totalPackets,
    allDisconnected,
  };
}
