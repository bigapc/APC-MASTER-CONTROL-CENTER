import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueScopeModeKey = HumanApprovalPacket['targetScope'];

export interface QueueScopeModeSummaryRow {
  readonly targetScope: QueueScopeModeKey;
  readonly isSimulatedDemo: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueScopeModeSummary {
  readonly rows: readonly QueueScopeModeSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueScopeModeTally {
  targetScope: QueueScopeModeKey;
  isSimulatedDemo: boolean;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueScopeModeSummary(
  packets: readonly HumanApprovalPacket[],
): QueueScopeModeSummary {
  const tally = new Map<string, QueueScopeModeTally>();

  for (const packet of packets) {
    const targetScope = packet.targetScope;
    const isSimulatedDemo = Boolean(packet.isSimulatedDemo);
    const key = JSON.stringify([targetScope, isSimulatedDemo]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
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

  const rows: QueueScopeModeSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byScope = a.targetScope.localeCompare(b.targetScope);
      if (byScope !== 0) {
        return byScope;
      }
      return Number(b.isSimulatedDemo) - Number(a.isSimulatedDemo);
    })
    .map((bucket) => ({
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
    totalPairs: rows.length,
    totalPackets,
  };
}
