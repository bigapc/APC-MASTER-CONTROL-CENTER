import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeModeCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeModeScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeModeSummaryRow {
  readonly companion: QueueCompanionScopeModeCompanionKey;
  readonly targetScope: QueueCompanionScopeModeScopeKey;
  readonly isSimulatedDemo: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeModeSummary {
  readonly rows: readonly QueueCompanionScopeModeSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeModeTally {
  companion: QueueCompanionScopeModeCompanionKey;
  targetScope: QueueCompanionScopeModeScopeKey;
  isSimulatedDemo: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeModeSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeModeSummary {
  const tally = new Map<string, QueueCompanionScopeModeTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isSimulatedDemo = Boolean(packet.isSimulatedDemo);
    const key = JSON.stringify([companion, targetScope, isSimulatedDemo]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isSimulatedDemo,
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

  const rows: QueueCompanionScopeModeSummaryRow[] = Array.from(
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
      return Number(b.isSimulatedDemo) - Number(a.isSimulatedDemo);
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isSimulatedDemo: bucket.isSimulatedDemo,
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
