import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueScopeStatusScopeKey = HumanApprovalPacket['targetScope'];
export type QueueScopeStatusValueKey = HumanApprovalPacket['status'];

export interface QueueScopeStatusSummaryRow {
  readonly targetScope: QueueScopeStatusScopeKey;
  readonly status: QueueScopeStatusValueKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueScopeStatusSummary {
  readonly rows: readonly QueueScopeStatusSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueScopeStatusTally {
  targetScope: QueueScopeStatusScopeKey;
  status: QueueScopeStatusValueKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueScopeStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueScopeStatusSummary {
  const tally = new Map<string, QueueScopeStatusTally>();

  for (const packet of packets) {
    const targetScope = packet.targetScope;
    const status = packet.status;
    const key = JSON.stringify([targetScope, status]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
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

  const rows: QueueScopeStatusSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byScope = a.targetScope.localeCompare(b.targetScope);
      if (byScope !== 0) {
        return byScope;
      }
      return a.status.localeCompare(b.status);
    })
    .map((bucket) => ({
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
    totalPairs: rows.length,
    totalPackets,
  };
}
