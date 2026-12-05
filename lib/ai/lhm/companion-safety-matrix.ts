import type {
  CompanionId,
  HumanApprovalPacket,
} from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

const ORDERED_COMPANIONS: readonly CompanionId[] = [
  'LHM',
  'HERMES',
  'MISSION_INTELLIGENCE',
];

export interface CompanionSafetyTierRow {
  readonly companion: CompanionId;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly totalCount: number;
  readonly pendingSafeDraftCount: number;
  readonly pendingUnsafeCount: number;
  readonly allSafe: boolean;
}

export interface CompanionSafetyMatrix {
  readonly rows: readonly CompanionSafetyTierRow[];
  readonly totalSafeDraftPackets: number;
  readonly totalUnsafePackets: number;
  readonly totalPackets: number;
  readonly allCompanionsSafe: boolean;
}

interface CompanionSafetyTally {
  safeDraftCount: number;
  unsafeCount: number;
  pendingSafeDraftCount: number;
  pendingUnsafeCount: number;
}

export function buildCompanionSafetyMatrix(
  packets: readonly HumanApprovalPacket[],
): CompanionSafetyMatrix {
  const tally = new Map<CompanionId, CompanionSafetyTally>();

  for (const companion of ORDERED_COMPANIONS) {
    tally.set(companion, {
      safeDraftCount: 0,
      unsafeCount: 0,
      pendingSafeDraftCount: 0,
      pendingUnsafeCount: 0,
    });
  }

  for (const packet of packets) {
    const bucket = tally.get(packet.companion)!;
    const inspection = inspectApprovalPacket([packet], packet.packetId);
    const { checks } = inspection;
    const isSafeDraft =
      checks.requiresHumanApproval &&
      checks.autoExecutedDisabled &&
      checks.simulatedDemoEnabled &&
      checks.bindingOfferDisabled &&
      checks.notConnected;
    const isPending = packet.status === 'PENDING_HUMAN_REVIEW';

    if (isSafeDraft) {
      bucket.safeDraftCount += 1;
      if (isPending) {
        bucket.pendingSafeDraftCount += 1;
      }
    } else {
      bucket.unsafeCount += 1;
      if (isPending) {
        bucket.pendingUnsafeCount += 1;
      }
    }
  }

  const rows: CompanionSafetyTierRow[] = ORDERED_COMPANIONS.map((companion) => {
    const bucket = tally.get(companion)!;
    const totalCount = bucket.safeDraftCount + bucket.unsafeCount;
    return {
      companion,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      totalCount,
      pendingSafeDraftCount: bucket.pendingSafeDraftCount,
      pendingUnsafeCount: bucket.pendingUnsafeCount,
      allSafe: bucket.unsafeCount === 0,
    };
  });

  const totalSafeDraftPackets = rows.reduce(
    (sum, row) => sum + row.safeDraftCount,
    0,
  );
  const totalUnsafePackets = rows.reduce(
    (sum, row) => sum + row.unsafeCount,
    0,
  );
  const totalPackets = totalSafeDraftPackets + totalUnsafePackets;

  return {
    rows,
    totalSafeDraftPackets,
    totalUnsafePackets,
    totalPackets,
    allCompanionsSafe: totalUnsafePackets === 0,
  };
}
