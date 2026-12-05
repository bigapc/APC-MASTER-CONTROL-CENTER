import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueModeConnectionStatusKey =
  HumanApprovalPacket['connectionStatus'];

export interface QueueModeConnectionSummaryRow {
  readonly isSimulatedDemo: boolean;
  readonly connectionStatus: QueueModeConnectionStatusKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueModeConnectionSummary {
  readonly rows: readonly QueueModeConnectionSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface QueueModeConnectionTally {
  isSimulatedDemo: boolean;
  connectionStatus: QueueModeConnectionStatusKey;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueModeConnectionSummary(
  packets: readonly HumanApprovalPacket[],
): QueueModeConnectionSummary {
  const tally = new Map<string, QueueModeConnectionTally>();

  for (const packet of packets) {
    const isSimulatedDemo = Boolean(packet.isSimulatedDemo);
    const connectionStatus = packet.connectionStatus;
    const key = JSON.stringify([isSimulatedDemo, connectionStatus]);

    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        isSimulatedDemo,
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

  const rows: QueueModeConnectionSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byMode = Number(b.isSimulatedDemo) - Number(a.isSimulatedDemo);
      if (byMode !== 0) {
        return byMode;
      }
      return a.connectionStatus.localeCompare(b.connectionStatus);
    })
    .map((bucket) => ({
      isSimulatedDemo: bucket.isSimulatedDemo,
      connectionStatus: bucket.connectionStatus,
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
