import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export interface TargetScopeQueueBreakdown {
  readonly targetScope: string;
  readonly totalCount: number;
  readonly pendingCount: number;
  readonly safeCount: number;
  readonly unsafeCount: number;
  readonly allSafeDrafts: boolean;
}

export function buildScopeQueueBreakdown(
  packets: readonly HumanApprovalPacket[],
): readonly TargetScopeQueueBreakdown[] {
  const scopes = Array.from(
    new Set(packets.map((packet) => packet.targetScope)),
  ).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  );

  return scopes.map((targetScope) => {
    const matching = packets.filter(
      (packet) => packet.targetScope === targetScope,
    );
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
      targetScope,
      totalCount: matching.length,
      pendingCount,
      safeCount,
      unsafeCount,
      allSafeDrafts: unsafeCount === 0,
    };
  });
}
