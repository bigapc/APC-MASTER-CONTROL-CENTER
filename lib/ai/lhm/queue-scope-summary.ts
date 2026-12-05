import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueScopeSummaryRow {
  readonly targetScope: string;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueScopeSummary {
  readonly rows: readonly QueueScopeSummaryRow[];
  readonly totalScopes: number;
  readonly totalPackets: number;
}

interface QueueScopeTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueScopeSummary(
  packets: readonly HumanApprovalPacket[],
): QueueScopeSummary {
  const tally = new Map<string, QueueScopeTally>();

  for (const packet of packets) {
    let bucket = tally.get(packet.targetScope);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(packet.targetScope, bucket);
    }

    const inspection = inspectApprovalPacket([packet], packet.packetId);
    const { checks } = inspection;
    const isSafeDraft =
      checks.requiresHumanApproval &&
      checks.autoExecutedDisabled &&
      checks.simulatedDemoEnabled &&
      checks.bindingOfferDisabled &&
      checks.notConnected;
    bucket.totalCount += 1;
    if (isSafeDraft) {
      bucket.safeDraftCount += 1;
    } else {
      bucket.unsafeCount += 1;
    }
    if (packet.status === 'PENDING_HUMAN_REVIEW') {
      bucket.pendingReviewCount += 1;
    }
  }

  const rows: QueueScopeSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([targetScope, bucket]) => ({
      targetScope,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);

  return {
    rows,
    totalScopes: rows.length,
    totalPackets,
  };
}
