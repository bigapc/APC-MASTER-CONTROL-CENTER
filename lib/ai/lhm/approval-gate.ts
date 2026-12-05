export type CompanionId = 'LHM' | 'HERMES' | 'MISSION_INTELLIGENCE';
export type ApprovalPacketStatus =
  | 'DRAFT'
  | 'PENDING_HUMAN_REVIEW'
  | 'APPROVED'
  | 'APPLIED'
  | 'ARCHIVED'
  | 'REJECTED';
export type ApprovalConnectionStatus = 'CONNECTED' | 'NOT_CONNECTED';
export type ApprovalPacketDraftStatus = 'DRAFT' | 'PUBLISHED' | 'FINALIZED';

export interface HumanApprovalPacket {
  readonly packetId: string;
  readonly companion: CompanionId;
  readonly proposedAction: string;
  readonly targetScope: string;
  readonly requiresHumanApproval: true;
  readonly autoExecuted: boolean;
  readonly isSimulatedDemo: boolean;
  readonly isBindingOffer: boolean;
  readonly connectionStatus: ApprovalConnectionStatus;
  readonly status: ApprovalPacketStatus;
  readonly draftStatus: ApprovalPacketDraftStatus;
}

export function createDraftApprovalPacket(input: {
  packetId: string;
  companion: CompanionId;
  proposedAction: string;
  targetScope: string;
}): HumanApprovalPacket {
  return {
    packetId: input.packetId,
    companion: input.companion,
    proposedAction: input.proposedAction,
    targetScope: input.targetScope,
    requiresHumanApproval: true,
    autoExecuted: false,
    isSimulatedDemo: true,
    isBindingOffer: false,
    connectionStatus: 'NOT_CONNECTED',
    status: 'PENDING_HUMAN_REVIEW',
    draftStatus: 'DRAFT',
  };
}
