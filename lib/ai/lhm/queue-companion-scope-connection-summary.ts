import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeConnectionCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeConnectionScopeKey =
  HumanApprovalPacket['targetScope'];
export type QueueCompanionScopeConnectionStatusKey =
  HumanApprovalPacket['connectionStatus'];

export interface QueueCompanionScopeConnectionSummaryRow {
  readonly companion: QueueCompanionScopeConnectionCompanionKey;
  readonly targetScope: QueueCompanionScopeConnectionScopeKey;
  readonly connectionStatus: QueueCompanionScopeConnectionStatusKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeConnectionSummary {
  readonly rows: readonly QueueCompanionScopeConnectionSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeConnectionTally {
  companion: QueueCompanionScopeConnectionCompanionKey;
  targetScope: QueueCompanionScopeConnectionScopeKey;
  connectionStatus: QueueCompanionScopeConnectionStatusKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeConnectionSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeConnectionSummary {
  const tally = new Map<string, QueueCompanionScopeConnectionTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const connectionStatus = packet.connectionStatus;
    const key = JSON.stringify([companion, targetScope, connectionStatus]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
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

  const rows: QueueCompanionScopeConnectionSummaryRow[] = Array.from(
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
      return a.connectionStatus.localeCompare(b.connectionStatus);
    })
    .map((bucket) => ({
      companion: bucket.companion,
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
    totalTriples: rows.length,
    totalPackets,
  };
}
