import type { HumanApprovalPacket } from './approval-gate.ts';
import {
  rankApprovalPacketsForReview,
  type RankedApprovalPacket,
} from './queue-priority-ranker.ts';
import {
  buildQueueReadinessSnapshot,
  type QueueReadinessSnapshot,
} from './queue-readiness-snapshot.ts';
import {
  buildQueueViolationSummary,
  type QueueViolationSummary,
} from './queue-violation-summary.ts';

export interface QueueActionDigest {
  readonly readiness: QueueReadinessSnapshot;
  readonly violations: QueueViolationSummary;
  readonly priorityQueue: readonly RankedApprovalPacket[];
  readonly topPriorityPacketId: string | null;
}

export function buildQueueActionDigest(
  packets: readonly HumanApprovalPacket[],
  maxPriorityItems = 5,
): QueueActionDigest {
  const safeLimit = Math.max(0, Math.floor(maxPriorityItems));
  const readiness = buildQueueReadinessSnapshot(packets);
  const violations = buildQueueViolationSummary(packets);
  const ranked = rankApprovalPacketsForReview(packets);
  const priorityQueue = ranked.slice(0, safeLimit);

  return {
    readiness,
    violations,
    priorityQueue,
    topPriorityPacketId: priorityQueue[0]?.packet.packetId ?? null,
  };
}
