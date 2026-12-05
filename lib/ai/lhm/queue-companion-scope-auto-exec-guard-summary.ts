import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeAutoExecGuardCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeAutoExecGuardScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeAutoExecGuardSummaryRow {
  readonly companion: QueueCompanionScopeAutoExecGuardCompanionKey;
  readonly targetScope: QueueCompanionScopeAutoExecGuardScopeKey;
  readonly isAutoExecGuardActive: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeAutoExecGuardSummary {
  readonly rows: readonly QueueCompanionScopeAutoExecGuardSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeAutoExecGuardTally {
  companion: QueueCompanionScopeAutoExecGuardCompanionKey;
  targetScope: QueueCompanionScopeAutoExecGuardScopeKey;
  isAutoExecGuardActive: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeAutoExecGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeAutoExecGuardSummary {
  const tally = new Map<string, QueueCompanionScopeAutoExecGuardTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isAutoExecGuardActive = packet.autoExecuted === false;
    const key = JSON.stringify([companion, targetScope, isAutoExecGuardActive]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isAutoExecGuardActive,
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

  const rows: QueueCompanionScopeAutoExecGuardSummaryRow[] = Array.from(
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
      return Number(b.isAutoExecGuardActive) - Number(a.isAutoExecGuardActive);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isAutoExecGuardActive: bucket.isAutoExecGuardActive,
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
