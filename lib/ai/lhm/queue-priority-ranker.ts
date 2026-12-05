import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface RankedApprovalPacket {
  readonly rank: number;
  readonly packet: HumanApprovalPacket;
  readonly isSafeDraftPacket: boolean;
  readonly isPendingHumanReview: boolean;
}

export function rankApprovalPacketsForReview(
  packets: readonly HumanApprovalPacket[],
): readonly RankedApprovalPacket[] {
  const enriched = packets.map((packet) => {
    const inspection = inspectApprovalPacket([packet], packet.packetId);
    const isSafeDraftPacket =
      inspection.checks.requiresHumanApproval &&
      inspection.checks.autoExecutedDisabled &&
      inspection.checks.simulatedDemoEnabled &&
      inspection.checks.bindingOfferDisabled &&
      inspection.checks.notConnected;

    return {
      packet,
      isSafeDraftPacket,
      isPendingHumanReview: packet.status === 'PENDING_HUMAN_REVIEW',
    };
  });

  enriched.sort((a, b) => {
    if (a.isSafeDraftPacket !== b.isSafeDraftPacket) {
      return a.isSafeDraftPacket ? 1 : -1;
    }
    if (a.isPendingHumanReview !== b.isPendingHumanReview) {
      return a.isPendingHumanReview ? -1 : 1;
    }
    return a.packet.packetId.localeCompare(b.packet.packetId);
  });

  return enriched.map((item, index) => ({
    rank: index + 1,
    packet: item.packet,
    isSafeDraftPacket: item.isSafeDraftPacket,
    isPendingHumanReview: item.isPendingHumanReview,
  }));
}
