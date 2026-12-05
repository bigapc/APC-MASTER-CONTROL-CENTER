export type CompanionId = 'LHM' | 'HERMES' | 'MISSION_INTELLIGENCE';

export interface HumanApprovalPacket {
  readonly packetId: string;
  readonly companion: CompanionId;
  readonly proposedAction: string;
  readonly targetScope: string;
  readonly requiresHumanApproval: true;
  readonly autoExecuted: false;
  readonly isSimulatedDemo: true;
  readonly connectionStatus: 'NOT_CONNECTED';
  readonly status: 'PENDING_HUMAN_REVIEW';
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
    connectionStatus: 'NOT_CONNECTED',
    status: 'PENDING_HUMAN_REVIEW',
  };
}
