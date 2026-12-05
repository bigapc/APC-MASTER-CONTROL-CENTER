import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueDraftStatusKey = HumanApprovalPacket['draftStatus'];

export interface QueueDraftStatusSummaryRow {
  readonly draftStatus: QueueDraftStatusKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueDraftStatusSummary {
  readonly rows: readonly QueueDraftStatusSummaryRow[];
  readonly totalDraftStatuses: number;
  readonly totalPackets: number;
  readonly allDrafts: boolean;
}

interface QueueDraftStatusTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueDraftStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueDraftStatusSummary {
  const tally = new Map<QueueDraftStatusKey, QueueDraftStatusTally>();

  for (const packet of packets) {
    let bucket = tally.get(packet.draftStatus);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(packet.draftStatus, bucket);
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

  const rows: QueueDraftStatusSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([draftStatus, bucket]) => ({
      draftStatus,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);
  const allDrafts = rows.every((row) => row.draftStatus === 'DRAFT');

  return {
    rows,
    totalDraftStatuses: rows.length,
    totalPackets,
    allDrafts,
  };
}
