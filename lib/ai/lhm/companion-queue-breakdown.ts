import type {
  CompanionId,
  HumanApprovalPacket,
} from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface CompanionQueueBreakdown {
  readonly companion: CompanionId;
  readonly totalCount: number;
  readonly pendingCount: number;
  readonly safeCount: number;
  readonly unsafeCount: number;
  readonly allSafeDrafts: boolean;
}

const ORDERED_COMPANIONS: readonly CompanionId[] = [
  'LHM',
  'HERMES',
  'MISSION_INTELLIGENCE',
];

export function buildCompanionQueueBreakdown(
  packets: readonly HumanApprovalPacket[],
): readonly CompanionQueueBreakdown[] {
  return ORDERED_COMPANIONS.map((companion) => {
    const matching = packets.filter((packet) => packet.companion === companion);
    const pendingCount = matching.filter(
      (packet) => packet.status === 'PENDING_HUMAN_REVIEW',
    ).length;

    let safeCount = 0;
    let unsafeCount = 0;

    for (const packet of matching) {
      const report = inspectApprovalPacket([packet], packet.packetId);
      if (report.isSafeDraftPacket) {
        safeCount += 1;
      } else {
        unsafeCount += 1;
      }
    }

    return {
      companion,
      totalCount: matching.length,
      pendingCount,
      safeCount,
      unsafeCount,
      allSafeDrafts: unsafeCount === 0,
    };
  });
}
