import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface ScopeSafetyTierRow {
  readonly targetScope: string;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly totalCount: number;
  readonly pendingSafeDraftCount: number;
  readonly pendingUnsafeCount: number;
  readonly allSafe: boolean;
}

export interface ScopeSafetyMatrix {
  readonly rows: readonly ScopeSafetyTierRow[];
  readonly totalSafeDraftPackets: number;
  readonly totalUnsafePackets: number;
  readonly totalPackets: number;
  readonly allScopesSafe: boolean;
}

interface ScopeSafetyTally {
  safeDraftCount: number;
  unsafeCount: number;
  pendingSafeDraftCount: number;
  pendingUnsafeCount: number;
}

export function buildScopeSafetyMatrix(
  packets: readonly HumanApprovalPacket[],
): ScopeSafetyMatrix {
  const tally = new Map<string, ScopeSafetyTally>();

  for (const packet of packets) {
    let bucket = tally.get(packet.targetScope);
    if (!bucket) {
      bucket = {
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingSafeDraftCount: 0,
        pendingUnsafeCount: 0,
      };
      tally.set(packet.targetScope, bucket);
    }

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

  const sortedScopes = Array.from(tally.keys()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  );
  const rows: ScopeSafetyTierRow[] = sortedScopes.map((targetScope) => {
    const bucket = tally.get(targetScope)!;
    const totalCount = bucket.safeDraftCount + bucket.unsafeCount;
    return {
      targetScope,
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
    allScopesSafe: totalUnsafePackets === 0,
  };
}
