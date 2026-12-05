import type { HumanApprovalPacket } from './approval-gate.ts';
import {
  buildApprovalQueueAuditSnapshot,
  type ApprovalQueueAuditSnapshot,
} from './approval-queue-audit.ts';
import {
  buildCompanionQueueBreakdown,
  type CompanionQueueBreakdown,
} from './companion-queue-breakdown.ts';
import {
  buildScopeQueueBreakdown,
  type TargetScopeQueueBreakdown,
} from './scope-queue-breakdown.ts';

export interface QueueReadinessSnapshot {
  readonly audit: ApprovalQueueAuditSnapshot;
  readonly companionBreakdowns: readonly CompanionQueueBreakdown[];
  readonly scopeBreakdowns: readonly TargetScopeQueueBreakdown[];
  readonly totalPendingHumanReview: number;
  readonly isQueueReadyForReview: boolean;
}

export function buildQueueReadinessSnapshot(
  packets: readonly HumanApprovalPacket[],
): QueueReadinessSnapshot {
  const audit = buildApprovalQueueAuditSnapshot(packets);
  const companionBreakdowns = buildCompanionQueueBreakdown(packets);
  const scopeBreakdowns = buildScopeQueueBreakdown(packets);

  const totalPendingHumanReview = companionBreakdowns.reduce(
    (sum, entry) => sum + entry.pendingCount,
    0,
  );

  const allCompanionsSafe = companionBreakdowns.every(
    (entry) => entry.allSafeDrafts,
  );
  const allScopesSafe = scopeBreakdowns.every((entry) => entry.allSafeDrafts);

  return {
    audit,
    companionBreakdowns,
    scopeBreakdowns,
    totalPendingHumanReview,
    isQueueReadyForReview:
      audit.allPacketsSafe && allCompanionsSafe && allScopesSafe,
  };
}
