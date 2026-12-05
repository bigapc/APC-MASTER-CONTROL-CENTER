import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueModeSummaryRow {
  readonly isSimulatedDemo: boolean;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueModeSummary {
  readonly rows: readonly QueueModeSummaryRow[];
  readonly totalModes: number;
  readonly totalPackets: number;
  readonly allSimulatedDemo: boolean;
}

interface QueueModeTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueModeSummary(
  packets: readonly HumanApprovalPacket[],
): QueueModeSummary {
  const tally = new Map<boolean, QueueModeTally>();

  for (const packet of packets) {
    const mode = Boolean(packet.isSimulatedDemo);
    let bucket = tally.get(mode);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(mode, bucket);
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

  const rows: QueueModeSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([isSimulatedDemo, bucket]) => ({
      isSimulatedDemo,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);
  const allSimulatedDemo = rows.every((row) => row.isSimulatedDemo);

  return {
    rows,
    totalModes: rows.length,
    totalPackets,
    allSimulatedDemo,
  };
}
