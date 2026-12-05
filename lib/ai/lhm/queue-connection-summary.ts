import type {
  ApprovalConnectionStatus,
  HumanApprovalPacket,
} from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueConnectionSummaryRow {
  readonly connectionStatus: ApprovalConnectionStatus;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
}

export interface QueueConnectionSummary {
  readonly rows: readonly QueueConnectionSummaryRow[];
  readonly totalConnectionStatuses: number;
  readonly totalPackets: number;
  readonly allDisconnected: boolean;
}

interface QueueConnectionTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
}

export function buildQueueConnectionSummary(
  packets: readonly HumanApprovalPacket[],
): QueueConnectionSummary {
  const tally = new Map<ApprovalConnectionStatus, QueueConnectionTally>();

  for (const packet of packets) {
    let bucket = tally.get(packet.connectionStatus);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
      };
      tally.set(packet.connectionStatus, bucket);
    }

    const inspection = inspectApprovalPacket([packet], packet.packetId);
    bucket.totalCount += 1;
    if (inspection.isSafeDraftPacket) {
      bucket.safeDraftCount += 1;
    } else {
      bucket.unsafeCount += 1;
    }
  }

  const rows: QueueConnectionSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([connectionStatus, bucket]) => ({
      connectionStatus,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);
  const allDisconnected = rows.every(
    (row) => row.connectionStatus === 'NOT_CONNECTED',
  );

  return {
    rows,
    totalConnectionStatuses: rows.length,
    totalPackets,
    allDisconnected,
  };
}
