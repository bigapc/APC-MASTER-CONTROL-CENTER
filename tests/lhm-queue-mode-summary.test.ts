import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueModeSummary } from '../lib/ai/lhm/queue-mode-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns an empty summary with allSimulatedDemo true', () => {
  assert.deepEqual(buildQueueModeSummary([]), {
    rows: [],
    totalModes: 0,
    totalPackets: 0,
    allSimulatedDemo: true,
  });
});

test('reports allSimulatedDemo true when every packet uses simulated mode', () => {
  const safeSimulatedLhm = createDraftApprovalPacket({
    packetId: 'pkt-mode-1801',
    companion: 'LHM',
    proposedAction: 'Leadership pilot simulated draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const unsafeSimulatedHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-mode-1802',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch guardrail check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueModeSummary([
    safeSimulatedLhm,
    unsafeSimulatedHermes,
  ]);

  assert.equal(summary.totalModes, 1);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allSimulatedDemo, true);
  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});

test('sorts modes and preserves input order when non-demo packets exist', () => {
  const safeSimulatedMissionIntel = createDraftApprovalPacket({
    packetId: 'pkt-mode-1803',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const safeNonDemoArchivedLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-mode-1804',
      companion: 'LHM',
      proposedAction: 'Non-demo boundary check item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    isSimulatedDemo: false,
    status: 'ARCHIVED',
  };
  const packets: readonly HumanApprovalPacket[] = [
    safeNonDemoArchivedLhm,
    safeSimulatedMissionIntel,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueModeSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalModes, 2);
  assert.equal(summary.totalPackets, 2);
  assert.equal(summary.allSimulatedDemo, false);
  assert.deepEqual(
    summary.rows.map((row) => row.isSimulatedDemo),
    [true, false],
  );
  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
      pendingReviewCount: 1,
    },
    {
      isSimulatedDemo: false,
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
      pendingReviewCount: 0,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-mode',
    companion: 'LHM',
    proposedAction: 'Simulated review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueModeSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      isSimulatedDemo: true,
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
      pendingReviewCount: 2,
    },
  ]);
});
