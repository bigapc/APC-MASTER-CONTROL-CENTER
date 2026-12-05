import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createDraftApprovalPacket,
  type HumanApprovalPacket,
} from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueCompanionScopeGuardMatrix } from '../lib/ai/lhm/queue-companion-scope-guard-matrix.ts';

describe('lib/ai/lhm/queue-companion-scope-guard-matrix unified guard rollup', () => {
  it('returns empty rows and zeroed summary totals for an empty queue', () => {
    const summary = buildQueueCompanionScopeGuardMatrix([]);

    assert.deepEqual(summary, {
      rows: [],
      totalPairs: 0,
      totalPackets: 0,
      totalSafeDraftPackets: 0,
      totalUnsafePackets: 0,
      totalPendingReviewPackets: 0,
      totalAllGuardsActivePackets: 0,
    });
  });

  it('aggregates guard flags, safe/pending counts, and boundary violations using default fixture rules', () => {
    const defaultHermes = createDraftApprovalPacket({
      packetId: 'pkt-matrix-5001',
      companion: 'HERMES',
      proposedAction: 'Default simulated Hermes packet',
      targetScope: 'apc-mcc/hermes-queue',
    });

    const defaultMissionIntel = createDraftApprovalPacket({
      packetId: 'pkt-matrix-5002',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Default simulated Mission Intelligence packet',
      targetScope: 'apc-mcc/knowledge-registry',
    });

    const unguardedLhm: HumanApprovalPacket = {
      ...createDraftApprovalPacket({
        packetId: 'pkt-matrix-5003',
        companion: 'LHM',
        proposedAction: 'Boundary violation test packet',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      isSimulatedDemo: false as unknown as true,
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
      isBindingOffer: true as unknown as false,
      autoExecuted: true as unknown as false,
      status: 'APPROVED' as unknown as 'DRAFT',
    };

    const summary = buildQueueCompanionScopeGuardMatrix([
      unguardedLhm,
      defaultMissionIntel,
      defaultHermes,
    ]);

    assert.equal(summary.totalPairs, 3);
    assert.equal(summary.totalPackets, 3);
    assert.equal(summary.totalSafeDraftPackets, 2);
    assert.equal(summary.totalUnsafePackets, 1);
    assert.equal(summary.totalPendingReviewPackets, 2);
    assert.equal(summary.totalAllGuardsActivePackets, 2);
    assert.deepEqual(
      summary.rows.map((row) => ({
        companion: row.companion,
        targetScope: row.targetScope,
        totalCount: row.totalCount,
        safeDraftCount: row.safeDraftCount,
        unsafeCount: row.unsafeCount,
        pendingReviewCount: row.pendingReviewCount,
        allGuardsActiveCount: row.allGuardsActiveCount,
        modeGuardActiveCount: row.modeGuardActiveCount,
        connectionStatusGuardActiveCount:
          row.connectionStatusGuardActiveCount,
        draftGuardActiveCount: row.draftGuardActiveCount,
        bindingOfferGuardActiveCount: row.bindingOfferGuardActiveCount,
        autoExecGuardActiveCount: row.autoExecGuardActiveCount,
      })),
      [
        {
          companion: 'HERMES',
          targetScope: 'apc-mcc/hermes-queue',
          totalCount: 1,
          safeDraftCount: 1,
          unsafeCount: 0,
          pendingReviewCount: 1,
          allGuardsActiveCount: 1,
          modeGuardActiveCount: 1,
          connectionStatusGuardActiveCount: 1,
          draftGuardActiveCount: 1,
          bindingOfferGuardActiveCount: 1,
          autoExecGuardActiveCount: 1,
        },
        {
          companion: 'LHM',
          targetScope: 'apc-mcc/leadership-pilot',
          totalCount: 1,
          safeDraftCount: 0,
          unsafeCount: 1,
          pendingReviewCount: 0,
          allGuardsActiveCount: 0,
          modeGuardActiveCount: 0,
          connectionStatusGuardActiveCount: 0,
          draftGuardActiveCount: 1,
          bindingOfferGuardActiveCount: 0,
          autoExecGuardActiveCount: 0,
        },
        {
          companion: 'MISSION_INTELLIGENCE',
          targetScope: 'apc-mcc/knowledge-registry',
          totalCount: 1,
          safeDraftCount: 1,
          unsafeCount: 0,
          pendingReviewCount: 1,
          allGuardsActiveCount: 1,
          modeGuardActiveCount: 1,
          connectionStatusGuardActiveCount: 1,
          draftGuardActiveCount: 1,
          bindingOfferGuardActiveCount: 1,
          autoExecGuardActiveCount: 1,
        },
      ],
    );
  });

  it('preserves input array immutability', () => {
    const first = createDraftApprovalPacket({
      packetId: 'pkt-matrix-5004',
      companion: 'LHM',
      proposedAction: 'Second alphabetically',
      targetScope: 'apc-mcc/leadership-pilot',
    });
    const second = createDraftApprovalPacket({
      packetId: 'pkt-matrix-5005',
      companion: 'HERMES',
      proposedAction: 'First alphabetically',
      targetScope: 'apc-mcc/hermes-queue',
    });

    const input: readonly HumanApprovalPacket[] = [first, second];
    const originalOrder = input.map((packet) => packet.packetId);

    buildQueueCompanionScopeGuardMatrix(input);

    assert.deepEqual(
      input.map((packet) => packet.packetId),
      originalOrder,
    );
  });

  it('inspects duplicate packet IDs independently', () => {
    const safePacket = createDraftApprovalPacket({
      packetId: 'pkt-duplicate-companion-scope-guard-matrix',
      companion: 'LHM',
      proposedAction: 'Human-gated leadership review',
      targetScope: 'apc-mcc/leadership-pilot',
    });
    const unsafePacket: HumanApprovalPacket = {
      ...safePacket,
      autoExecuted: true,
    };

    const summary = buildQueueCompanionScopeGuardMatrix([
      safePacket,
      unsafePacket,
    ]);

    assert.deepEqual(summary.rows, [
      {
        companion: 'LHM',
        targetScope: 'apc-mcc/leadership-pilot',
        totalCount: 2,
        safeDraftCount: 1,
        unsafeCount: 1,
        pendingReviewCount: 2,
        allGuardsActiveCount: 1,
        modeGuardActiveCount: 2,
        connectionStatusGuardActiveCount: 2,
        draftGuardActiveCount: 2,
        bindingOfferGuardActiveCount: 2,
        autoExecGuardActiveCount: 1,
      },
    ]);
  });
});
