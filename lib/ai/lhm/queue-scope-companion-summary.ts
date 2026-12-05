import type {
  CompanionId,
  HumanApprovalPacket,
} from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface ScopeCompanionSummaryRow {
  readonly targetScope: string;
  readonly companion: CompanionId;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
}

export interface QueueScopeCompanionSummary {
  readonly rows: readonly ScopeCompanionSummaryRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
}

interface ScopeCompanionTally {
  targetScope: string;
  companion: CompanionId;
  totalCount: number;
  safeDraftCount: number;
  unsafeCount: number;
  pendingReviewCount: number;
}

export function buildQueueScopeCompanionSummary(
  packets: readonly HumanApprovalPacket[],
): QueueScopeCompanionSummary {
  const tally = new Map<string, ScopeCompanionTally>();

  for (const packet of packets) {
    const key = `${packet.targetScope}::${packet.companion}`;
    let bucket = tally.get(key);
    if (!bucket) {
      bucket = {
        targetScope: packet.targetScope,
        companion: packet.companion,
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
      };
      tally.set(key, bucket);
    }

    const inspection = inspectApprovalPacket([packet], packet.packetId);
    const { checks } = inspection;
    const isSafeDraft =
      checks.requiresHumanApproval &&
      checks.autoExecutedDisabled &&
      checks.simulatedDemoEnabled &&
      checks.bindingOfferDisabled &&
      checks.notConnected;
    bucket.totalCount += 1;
    if (isSafeDraft) {
      bucket.safeDraftCount += 1;
    } else {
      bucket.unsafeCount += 1;
    }
    if (packet.status === 'PENDING_HUMAN_REVIEW') {
      bucket.pendingReviewCount += 1;
    }
  }

  const rows: ScopeCompanionSummaryRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const scopeCompare = a.targetScope.localeCompare(b.targetScope);
      if (scopeCompare !== 0) {
        return scopeCompare;
      }
      return a.companion.localeCompare(b.companion);
    })
    .map((bucket) => ({
      targetScope: bucket.targetScope,
      companion: bucket.companion,
      totalCount: bucket.totalCount,
      safeDraftCount: bucket.safeDraftCount,
      unsafeCount: bucket.unsafeCount,
      pendingReviewCount: bucket.pendingReviewCount,
    }));

  const totalPackets = rows.reduce((sum, row) => sum + row.totalCount, 0);

  return {
    rows,
    totalPairs: rows.length,
    totalPackets,
  };
}
