import type {
  CompanionId,
  HumanApprovalPacket,
} from './approval-gate.ts';

export interface CompanionReviewSummary {
  readonly companion: CompanionId;
  readonly pendingCount: number;
  readonly allRequireHumanApproval: boolean;
  readonly noneAutoExecuted: boolean;
  readonly allSimulatedDemo: boolean;
  readonly allNotConnected: boolean;
}

export function summarizeApprovalQueue(
  packets: readonly HumanApprovalPacket[],
): readonly CompanionReviewSummary[] {
  const companions: readonly CompanionId[] = [
    'LHM',
    'HERMES',
    'MISSION_INTELLIGENCE',
  ];

  return companions.map((companion) => {
    const matching = packets.filter((packet) => packet.companion === companion);

    return {
      companion,
      pendingCount: matching.filter(
        (packet) => packet.status === 'PENDING_HUMAN_REVIEW',
      ).length,
      allRequireHumanApproval: matching.every(
        (packet) => packet.requiresHumanApproval === true,
      ),
      noneAutoExecuted: matching.every((packet) => packet.autoExecuted === false),
      allSimulatedDemo: matching.every(
        (packet) => packet.isSimulatedDemo === true,
      ),
      allNotConnected: matching.every(
        (packet) => packet.connectionStatus === 'NOT_CONNECTED',
      ),
    };
  });
}
