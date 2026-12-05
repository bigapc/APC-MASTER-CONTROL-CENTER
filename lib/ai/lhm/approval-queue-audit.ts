import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';
import {
  summarizeApprovalQueue,
  type CompanionReviewSummary,
} from './review-queue-summary.ts';

export interface ApprovalQueueAuditSnapshot {
  readonly totalPackets: number;
  readonly safeDraftPacketCount: number;
  readonly unsafePacketIds: readonly string[];
  readonly allPacketsSafe: boolean;
  readonly companionSummaries: readonly CompanionReviewSummary[];
}

export function buildApprovalQueueAuditSnapshot(
  packets: readonly HumanApprovalPacket[],
): ApprovalQueueAuditSnapshot {
  const reports = packets.map((packet) =>
    inspectApprovalPacket([packet], packet.packetId),
  );
  const unsafePacketIds = reports
    .filter((report) => !report.isSafeDraftPacket)
    .map((report) => report.packetId);
  const safeDraftPacketCount = reports.filter(
    (report) => report.isSafeDraftPacket,
  ).length;

  return {
    totalPackets: packets.length,
    safeDraftPacketCount,
    unsafePacketIds,
    allPacketsSafe: unsafePacketIds.length === 0,
    companionSummaries: summarizeApprovalQueue(packets),
  };
}
