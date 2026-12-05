import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueReadinessSnapshot } from '../lib/ai/lhm/queue-readiness-snapshot.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

describe('queue readiness snapshot', () => {
  it('reports an empty queue as ready with zero pending items and safe companions', () => {
    const snapshot = buildQueueReadinessSnapshot([]);

    assert.equal(snapshot.totalPendingHumanReview, 0);
    assert.equal(snapshot.isQueueReadyForReview, true);
    assert.equal(snapshot.audit.totalPackets, 0);
    assert.equal(snapshot.audit.safeDraftPacketCount, 0);
    assert.deepEqual(snapshot.audit.unsafePacketIds, []);
    assert.equal(snapshot.audit.allPacketsSafe, true);
    assert.equal(snapshot.companionBreakdowns.length, 3);
    assert.deepEqual(snapshot.scopeBreakdowns, []);
    for (const entry of snapshot.companionBreakdowns) {
      assert.equal(entry.totalCount, 0);
      assert.equal(entry.pendingCount, 0);
      assert.equal(entry.safeCount, 0);
      assert.equal(entry.unsafeCount, 0);
      assert.equal(entry.allSafeDrafts, true);
    }
  });

  it('marks a valid queue ready and aggregates pending counts across scopes', () => {
    const packets: readonly HumanApprovalPacket[] = [
      createDraftApprovalPacket({
        packetId: 'pkt-readiness-601',
        companion: 'LHM',
        proposedAction: 'Draft leadership pilot review summary',
        targetScope: 'apc-mcc/leadership-pilot',
      }),
      createDraftApprovalPacket({
        packetId: 'pkt-readiness-602',
        companion: 'HERMES',
        proposedAction: 'Prepare simulated dispatch workflow preview',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      createDraftApprovalPacket({
        packetId: 'pkt-readiness-603',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Audit knowledge registry entries',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
    ];

    const snapshot = buildQueueReadinessSnapshot(packets);

    assert.equal(snapshot.totalPendingHumanReview, 3);
    assert.equal(snapshot.isQueueReadyForReview, true);
    assert.equal(snapshot.audit.totalPackets, 3);
    assert.equal(snapshot.audit.safeDraftPacketCount, 3);
    assert.deepEqual(snapshot.audit.unsafePacketIds, []);
    assert.equal(snapshot.audit.allPacketsSafe, true);
    assert.deepEqual(
      snapshot.scopeBreakdowns.map((entry) => entry.targetScope),
      [
        'apc-mcc/hermes-queue',
        'apc-mcc/knowledge-registry',
        'apc-mcc/leadership-pilot',
      ],
    );
  });

  it('blocks readiness and surfaces unsafe packets across companions and scopes', () => {
    const safeLhmPacket = createDraftApprovalPacket({
      packetId: 'pkt-readiness-safe-701',
      companion: 'LHM',
      proposedAction: 'Safe leadership review draft',
      targetScope: 'apc-mcc/leadership-pilot',
    });
    const unsafeHermesPacket: HumanApprovalPacket = {
      ...createDraftApprovalPacket({
        packetId: 'pkt-readiness-unsafe-702',
        companion: 'HERMES',
        proposedAction: 'Simulated dispatch boundary test',
        targetScope: 'apc-mcc/hermes-queue',
      }),
      autoExecuted: true as unknown as false,
      connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    };
    const unsafeMissionIntelPacket: HumanApprovalPacket = {
      ...createDraftApprovalPacket({
        packetId: 'pkt-readiness-unsafe-703',
        companion: 'MISSION_INTELLIGENCE',
        proposedAction: 'Simulated knowledge check',
        targetScope: 'apc-mcc/knowledge-registry',
      }),
      isSimulatedDemo: false as unknown as true,
    };

    const snapshot = buildQueueReadinessSnapshot([
      safeLhmPacket,
      unsafeHermesPacket,
      unsafeMissionIntelPacket,
    ]);

    assert.equal(snapshot.totalPendingHumanReview, 3);
    assert.equal(snapshot.isQueueReadyForReview, false);
    assert.equal(snapshot.audit.totalPackets, 3);
    assert.equal(snapshot.audit.safeDraftPacketCount, 1);
    assert.deepEqual(snapshot.audit.unsafePacketIds, [
      'pkt-readiness-unsafe-702',
      'pkt-readiness-unsafe-703',
    ]);
    assert.equal(snapshot.audit.allPacketsSafe, false);

    assert.equal(
      snapshot.companionBreakdowns.find((entry) => entry.companion === 'LHM')
        ?.allSafeDrafts,
      true,
    );
    assert.equal(
      snapshot.companionBreakdowns.find((entry) => entry.companion === 'HERMES')
        ?.allSafeDrafts,
      false,
    );
    assert.equal(
      snapshot.companionBreakdowns.find(
        (entry) => entry.companion === 'MISSION_INTELLIGENCE',
      )?.allSafeDrafts,
      false,
    );

    assert.equal(
      snapshot.scopeBreakdowns.find(
        (entry) => entry.targetScope === 'apc-mcc/leadership-pilot',
      )?.allSafeDrafts,
      true,
    );
    assert.equal(
      snapshot.scopeBreakdowns.find(
        (entry) => entry.targetScope === 'apc-mcc/hermes-queue',
      )?.allSafeDrafts,
      false,
    );
    assert.equal(
      snapshot.scopeBreakdowns.find(
        (entry) => entry.targetScope === 'apc-mcc/knowledge-registry',
      )?.allSafeDrafts,
      false,
    );
  });
});
