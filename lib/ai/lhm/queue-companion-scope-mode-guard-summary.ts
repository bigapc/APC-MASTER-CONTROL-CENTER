import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueCompanionScopeModeGuardCompanionKey =
  HumanApprovalPacket['companion'];
export type QueueCompanionScopeModeGuardScopeKey =
  HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeModeGuardSummaryRow {
  readonly companion: QueueCompanionScopeModeGuardCompanionKey;
  readonly targetScope: QueueCompanionScopeModeGuardScopeKey;
  readonly isSimulatedDemoGuardActive: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueCompanionScopeModeGuardSummary {
  readonly rows: readonly QueueCompanionScopeModeGuardSummaryRow[];
  readonly totalTriples: number;
  readonly totalPackets: number;
}

interface QueueCompanionScopeModeGuardTally {
  companion: QueueCompanionScopeModeGuardCompanionKey;
  targetScope: QueueCompanionScopeModeGuardScopeKey;
  isSimulatedDemoGuardActive: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueCompanionScopeModeGuardSummary(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeModeGuardSummary {
  const tally = new Map<string, QueueCompanionScopeModeGuardTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const isSimulatedDemoGuardActive = Boolean(packet.isSimulatedDemo);
    const key = JSON.stringify([
      companion,
      targetScope,
      isSimulatedDemoGuardActive,
    ]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        isSimulatedDemoGuardActive,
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

  const rows: QueueCompanionScopeModeGuardSummaryRow[] = Array.from(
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
        Number(b.isSimulatedDemoGuardActive) -
        Number(a.isSimulatedDemoGuardActive)
      );
    })
    .map((bucket) => ({
      companion: bucket.companion,
      targetScope: bucket.targetScope,
      isSimulatedDemoGuardActive: bucket.isSimulatedDemoGuardActive,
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
