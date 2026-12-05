import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface QueueViolationSummary {
  readonly totalInspectedPackets: number;
  readonly safeDraftPacketCount: number;
  readonly unsafePacketCount: number;
  readonly nonDraftStatusCount: number;
  readonly connectedStatusCount: number;
  readonly nonSimulatedDemoCount: number;
  readonly bindingOfferCount: number;
  readonly autoExecutedCount: number;
  readonly missingHumanApprovalCount: number;
  readonly hasAnyViolations: boolean;
}

export function buildQueueViolationSummary(
  packets: readonly HumanApprovalPacket[],
): QueueViolationSummary {
  let safeDraftPacketCount = 0;
  let unsafePacketCount = 0;
  let nonDraftStatusCount = 0;
  let connectedStatusCount = 0;
  let nonSimulatedDemoCount = 0;
  let bindingOfferCount = 0;
  let autoExecutedCount = 0;
  let missingHumanApprovalCount = 0;

  for (const packet of packets) {
    const inspection = inspectApprovalPacket([packet], packet.packetId);
    if (inspection.isSafeDraftPacket) {
      safeDraftPacketCount += 1;
      continue;
    }

    unsafePacketCount += 1;

    if (packet.status !== 'DRAFT' && packet.status !== 'PENDING_HUMAN_REVIEW') {
      nonDraftStatusCount += 1;
    }
    if (packet.connectionStatus !== 'NOT_CONNECTED') {
      connectedStatusCount += 1;
    }
    if (packet.isSimulatedDemo !== true) {
      nonSimulatedDemoCount += 1;
    }
    if (packet.isBindingOffer !== false) {
      bindingOfferCount += 1;
    }
    if (packet.autoExecuted !== false) {
      autoExecutedCount += 1;
    }
    if (packet.requiresHumanApproval !== true) {
      missingHumanApprovalCount += 1;
    }
  }

  return {
    totalInspectedPackets: packets.length,
    safeDraftPacketCount,
    unsafePacketCount,
    nonDraftStatusCount,
    connectedStatusCount,
    nonSimulatedDemoCount,
    bindingOfferCount,
    autoExecutedCount,
    missingHumanApprovalCount,
    hasAnyViolations: unsafePacketCount > 0,
  };
}
