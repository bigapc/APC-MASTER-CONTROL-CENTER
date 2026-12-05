import type { HumanApprovalPacket } from './approval-gate.ts';

export interface PacketGuardrailReport {
  readonly found: boolean;
  readonly packetId: string;
  readonly isSafeDraftPacket: boolean;
  readonly checks: {
    readonly requiresHumanApproval: boolean;
    readonly autoExecutedDisabled: boolean;
    readonly simulatedDemoEnabled: boolean;
    readonly bindingOfferDisabled: boolean;
    readonly notConnected: boolean;
    readonly draftOrPendingStatus: boolean;
    readonly pendingHumanReview: boolean;
  };
}

export function inspectApprovalPacket(
  packets: readonly HumanApprovalPacket[],
  packetId: string,
): PacketGuardrailReport {
  const match = packets.find((packet) => packet.packetId === packetId);

  if (!match) {
    return {
      found: false,
      packetId,
      isSafeDraftPacket: false,
      checks: {
        requiresHumanApproval: false,
        autoExecutedDisabled: false,
        simulatedDemoEnabled: false,
        bindingOfferDisabled: false,
        notConnected: false,
        draftOrPendingStatus: false,
        pendingHumanReview: false,
      },
    };
  }

  const requiresHumanApproval = match.requiresHumanApproval === true;
  const autoExecutedDisabled = match.autoExecuted === false;
  const simulatedDemoEnabled = match.isSimulatedDemo === true;
  const bindingOfferDisabled = match.isBindingOffer === false;
  const notConnected = match.connectionStatus === 'NOT_CONNECTED';
  const draftOrPendingStatus =
    match.status === 'DRAFT' || match.status === 'PENDING_HUMAN_REVIEW';
  const pendingHumanReview = match.status === 'PENDING_HUMAN_REVIEW';

  return {
    found: true,
    packetId,
    isSafeDraftPacket:
      requiresHumanApproval &&
      autoExecutedDisabled &&
      simulatedDemoEnabled &&
      bindingOfferDisabled &&
      notConnected &&
      draftOrPendingStatus,
    checks: {
      requiresHumanApproval,
      autoExecutedDisabled,
      simulatedDemoEnabled,
      bindingOfferDisabled,
      notConnected,
      draftOrPendingStatus,
      pendingHumanReview,
    },
  };
}
