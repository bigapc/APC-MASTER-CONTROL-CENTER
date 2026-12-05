import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeConnectionStatusGuardCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeConnectionStatusGuardScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeConnectionStatusGuardSummaryRow {
  readonly companion: QueueCompanionScopeConnectionStatusGuardCompanionKey;
  readonly targetScope: QueueCompanionScopeConnectionStatusGuardScopeKey;
  readonly isConnectionStatusGuardActive: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeConnectionStatusGuardSummary {
  readonly rows: readonly QueueCompanionScopeConnectionStatusGuardSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeConnectionStatusGuardTally {
  companion: QueueCompanionScopeConnectionStatusGuardCompanionKey;
  targetScope: QueueCompanionScopeConnectionStatusGuardScopeKey;
  isConnectionStatusGuardActive: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeConnectionStatusGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeConnectionStatusGuardSummary {
  const tally = new Map<string, QueueCompanionScopeConnectionStatusGuardTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isConnectionStatusGuardActive =
      packet.connectionStatus === 'NOT_CONNECTED';
    const key = JSON.stringify([
      companion,
      targetScope,
      isConnectionStatusGuardActive,
    ]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isConnectionStatusGuardActive,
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

  const rows: QueueCompanionScopeConnectionStatusGuardSummaryRow[] = Array.from(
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
      return (
        Number(b.isConnectionStatusGuardActive) -
        Number(a.isConnectionStatusGuardActive)
      );
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isConnectionStatusGuardActive: bucket.isConnectionStatusGuardActive,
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
