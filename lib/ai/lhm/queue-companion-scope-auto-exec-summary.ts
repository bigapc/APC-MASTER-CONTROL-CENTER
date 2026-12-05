import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeAutoExecCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeAutoExecScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeAutoExecSummaryRow {
  readonly companion: QueueCompanionScopeAutoExecCompanionKey;
  readonly targetScope: QueueCompanionScopeAutoExecScopeKey;
  readonly autoExecuted: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeAutoExecSummary {
  readonly rows: readonly QueueCompanionScopeAutoExecSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeAutoExecTally {
  companion: QueueCompanionScopeAutoExecCompanionKey;
  targetScope: QueueCompanionScopeAutoExecScopeKey;
  autoExecuted: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeAutoExecSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeAutoExecSummary {
  const tally = new Map<string, QueueCompanionScopeAutoExecTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const autoExecuted = Boolean(packet.autoExecuted);
    const key = JSON.stringify([companion, targetScope, autoExecuted]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        autoExecuted,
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

  const rows: QueueCompanionScopeAutoExecSummaryRow[] = Array.from(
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
      return Number(a.autoExecuted) - Number(b.autoExecuted);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      autoExecuted: bucket.autoExecuted,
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
