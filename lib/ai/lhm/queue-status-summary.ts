import type {
  ApprovalPacketStatus,
  HumanApprovalPacket,
} from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueStatusSummaryRow {
  readonly status: ApprovalPacketStatus;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
}

export interface QueueStatusSummary {
  readonly rows: readonly QueueStatusSummaryRow[];
  readonly totalStatuses: number;
  readonly totalPackets: number;
}

interface QueueStatusTally {
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
}

export function buildQueueStatusSummary(
  packets: readonly HumanApprovalPacket[],
): QueueStatusSummary {
  const tally = new Map<ApprovalPacketStatus, QueueStatusTally>();

  for (const packet of packets) {
    let bucket = tally.get(packet.status);
    if (!bucket) {
      bucket = {
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
      };
      tally.set(packet.status, bucket);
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
  }

  const rows: QueueStatusSummaryRow[] = Array.from(tally.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([status, bucket]) => ({
      status,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);

  return {
    rows,
    totalStatuses: rows.length,
    totalPackets,
  };
}
