import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeConnectionGuardCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeConnectionGuardScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeConnectionGuardSummaryRow {
  readonly companion: QueueCompanionScopeConnectionGuardCompanionKey;
  readonly targetScope: QueueCompanionScopeConnectionGuardScopeKey;
  readonly isDisconnectedGuardActive: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeConnectionGuardSummary {
  readonly rows: readonly QueueCompanionScopeConnectionGuardSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeConnectionGuardTally {
  companion: QueueCompanionScopeConnectionGuardCompanionKey;
  targetScope: QueueCompanionScopeConnectionGuardScopeKey;
  isDisconnectedGuardActive: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeConnectionGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeConnectionGuardSummary {
  const tally = new Map<string, QueueCompanionScopeConnectionGuardTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isDisconnectedGuardActive =
      packet.connectionStatus === 'NOT_CONNECTED';
    const key = JSON.stringify([
      companion,
      targetScope,
      isDisconnectedGuardActive,
    ]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isDisconnectedGuardActive,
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

  const rows: QueueCompanionScopeConnectionGuardSummaryRow[] = Array.from(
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
        Number(b.isDisconnectedGuardActive) -
        Number(a.isDisconnectedGuardActive)
      );
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isDisconnectedGuardActive: bucket.isDisconnectedGuardActive,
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
