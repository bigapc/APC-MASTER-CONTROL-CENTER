import type { HumanApprovalPacket } from './approval-gate.ts';
import { inspectApprovalPacket } from './approval-packet-inspector.ts';

export type QueueGuardCompanionKey = HumanApprovalPacket['companion'];
export type QueueGuardScopeKey = HumanApprovalPacket['targetScope'];

export interface QueueCompanionScopeGuardMatrixRow {
  readonly companion: QueueGuardCompanionKey;
  readonly targetScope: QueueGuardScopeKey;
  readonly totalCount: number;
  readonly safeDraftCount: number;
  readonly unsafeCount: number;
  readonly pendingReviewCount: number;
  readonly allGuardsActiveCount: number;
  readonly modeGuardActiveCount: number;
  readonly connectionStatusGuardActiveCount: number;
  readonly draftGuardActiveCount: number;
  readonly bindingOfferGuardActiveCount: number;
  readonly autoExecGuardActiveCount: number;
}

export interface QueueCompanionScopeGuardMatrixSummary {
  readonly rows: readonly QueueCompanionScopeGuardMatrixRow[];
  readonly totalPairs: number;
  readonly totalPackets: number;
  readonly totalSafeDraftPackets: number;
  readonly totalUnsafePackets: number;
  readonly totalPendingReviewPackets: number;
  readonly totalAllGuardsActivePackets: number;
}

type QueueCompanionScopeGuardMatrixTally = {
  -readonly [Key in keyof QueueCompanionScopeGuardMatrixRow]: QueueCompanionScopeGuardMatrixRow[Key];
};

export function buildQueueCompanionScopeGuardMatrix(
  packets: readonly HumanApprovalPacket[],
): QueueCompanionScopeGuardMatrixSummary {
  const tally = new Map<string, QueueCompanionScopeGuardMatrixTally>();

  for (const packet of packets) {
    const companion = packet.companion;
    const targetScope = packet.targetScope;
    const key = JSON.stringify([companion, targetScope]);
    let bucket = tally.get(key);

    if (!bucket) {
      bucket = {
        companion,
        targetScope,
        totalCount: 0,
        safeDraftCount: 0,
        unsafeCount: 0,
        pendingReviewCount: 0,
        allGuardsActiveCount: 0,
        modeGuardActiveCount: 0,
        connectionStatusGuardActiveCount: 0,
        draftGuardActiveCount: 0,
        bindingOfferGuardActiveCount: 0,
        autoExecGuardActiveCount: 0,
      };
      tally.set(key, bucket);
    }

    const inspection = inspectApprovalPacket([packet], packet.packetId);
    const isModeGuardActive = packet.isSimulatedDemo === true;
    const isConnectionStatusGuardActive =
      packet.connectionStatus === 'NOT_CONNECTED';
    const isDraftGuardActive = packet.draftStatus === 'DRAFT';
    const isBindingOfferGuardActive = packet.isBindingOffer === false;
    const isAutoExecGuardActive = packet.autoExecuted === false;
    const areAllGuardsActive =
      isModeGuardActive &&
      isConnectionStatusGuardActive &&
      isDraftGuardActive &&
      isBindingOfferGuardActive &&
      isAutoExecGuardActive;

    bucket.totalCount += 1;
    if (inspection.isSafeDraftPacket) {
      bucket.safeDraftCount += 1;
    } else {
      bucket.unsafeCount += 1;
    }
    if (packet.status === 'PENDING_HUMAN_REVIEW') {
      bucket.pendingReviewCount += 1;
    }
    if (areAllGuardsActive) {
      bucket.allGuardsActiveCount += 1;
    }
    if (isModeGuardActive) {
      bucket.modeGuardActiveCount += 1;
    }
    if (isConnectionStatusGuardActive) {
      bucket.connectionStatusGuardActiveCount += 1;
    }
    if (isDraftGuardActive) {
      bucket.draftGuardActiveCount += 1;
    }
    if (isBindingOfferGuardActive) {
      bucket.bindingOfferGuardActiveCount += 1;
    }
    if (isAutoExecGuardActive) {
      bucket.autoExecGuardActiveCount += 1;
    }
  }

  const rows: QueueCompanionScopeGuardMatrixRow[] = Array.from(tally.values())
    .sort((a, b) => {
      const byCompanion = a.companion.localeCompare(b.companion);
      if (byCompanion !== 0) {
        return byCompanion;
      }
      return a.targetScope.localeCompare(b.targetScope);
    })
    .map((bucket) => ({ ...bucket }));

  return {
    rows,
    totalPairs: rows.length,
    totalPackets: rows.reduce((sum, row) => sum + row.totalCount, 0),
    totalSafeDraftPackets: rows.reduce(
      (sum, row) => sum + row.safeDraftCount,
      0,
    ),
    totalUnsafePackets: rows.reduce((sum, row) => sum + row.unsafeCount, 0),
    totalPendingReviewPackets: rows.reduce(
      (sum, row) => sum + row.pendingReviewCount,
      0,
    ),
    totalAllGuardsActivePackets: rows.reduce(
      (sum, row) => sum + row.allGuardsActiveCount,
      0,
    ),
  };
}
