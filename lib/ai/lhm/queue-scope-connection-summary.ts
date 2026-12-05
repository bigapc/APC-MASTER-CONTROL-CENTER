import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueScopeConnectionScopeKey =
  HumanApprovalPacket['targetScope'];
export type QueueScopeConnectionStatusKey =
  HumanApprovalPacket['connectionStatus'];

export interface QueueScopeConnectionSummaryRow {
  readonly targetScope: QueueScopeConnectionScopeKey;
  readonly connectionStatus: QueueScopeConnectionStatusKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueScopeConnectionSummary {
  readonly rows: readonly QueueScopeConnectionSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueScopeConnectionTally {
  targetScope: QueueScopeConnectionScopeKey;
  connectionStatus: QueueScopeConnectionStatusKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueScopeConnectionSummary(
  packets: readonly HumanApprovalPacket[],
): QueueScopeConnectionSummary {
  const tally = new Map<string, QueueScopeConnectionTally>();

  for (const packet of packets) {
    const targetScope = packet.targetScope;
    const connectionStatus = packet.connectionStatus;
    const key = JSON.stringify([targetScope, connectionStatus]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        targetScope,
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

  const rows: QueueScopeConnectionSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byScope = a.targetScope.localeCompare(b.targetScope);
      if (byScope !== 0) {
        return byScope;
      }
      return a.connectionStatus.localeCompare(b.connectionStatus);
    })
    .map((bucket) => ({
      targetScope: bucket.targetScope,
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
