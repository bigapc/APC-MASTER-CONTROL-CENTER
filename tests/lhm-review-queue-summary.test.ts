import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { summarizeApprovalQueue } from '../lib/ai/lhm/review-queue-summary.ts';

test('summarizes pending review counts and guardrails for every companion', () => {
  const packets = [
    createDraftApprovalPacket({
      packetId: 'pkt-lhm-1',
      companion: 'LHM',
      proposedAction: 'Draft leadership pilot review checklist',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-lhm-2',
      companion: 'LHM',
      proposedAction: 'Prepare knowledge source read-only audit note',
      targetScope: 'apc-mcc/knowledge-registry',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-hermes-1',
      companion: 'HERMES',
      proposedAction: 'Draft dispatch workflow preview',
      targetScope: 'apc-mcc/hermes-queue',
    }),
  ];

  const summaries = summarizeApprovalQueue(packets);
  const byCompanion = new Map(
    summaries.map((summary) => [summary.companion, summary]),
  );

  assert.equal(byCompanion.get('LHM')?.pendingCount, 2);
  assert.equal(byCompanion.get('HERMES')?.pendingCount, 1);
  assert.equal(byCompanion.get('MISSION_INTELLIGENCE')?.pendingCount, 0);

  for (const summary of summaries) {
    assert.equal(summary.allRequireHumanApproval, true);
    assert.equal(summary.noneAutoExecuted, true);
    assert.equal(summary.allSimulatedDemo, true);
    assert.equal(summary.allNotConnected, true);
  }
});

test('summarizes empty queues for all companions', () => {
  const summaries = summarizeApprovalQueue([]);

  assert.deepEqual(
    summaries.map((summary) => summary.companion),
    ['LHM', 'HERMES', 'MISSION_INTELLIGENCE'],
  );
  for (const summary of summaries) {
    assert.equal(summary.pendingCount, 0);
    assert.equal(summary.allRequireHumanApproval, true);
    assert.equal(summary.noneAutoExecuted, true);
    assert.equal(summary.allSimulatedDemo, true);
    assert.equal(summary.allNotConnected, true);
  }
});

test('flags guardrail violations in any packet', () => {
  const validLhmPacket = createDraftApprovalPacket({
    packetId: 'pkt-lhm-ok',
    companion: 'LHM',
    proposedAction: 'Review draft summary',
    targetScope: 'apc-mcc/review',
  });
  const unsafeMissionPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-mi-unsafe',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Simulated check',
      targetScope: 'apc-mcc/intel',
    }),
    autoExecuted: true as unknown as false,
    isSimulatedDemo: false as unknown as true,
    connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
  };

  const summaries = summarizeApprovalQueue([validLhmPacket, unsafeMissionPacket]);
  const missionSummary = summaries.find(
    (summary) => summary.companion === 'MISSION_INTELLIGENCE',
  );

  assert.equal(missionSummary?.pendingCount, 1);
  assert.equal(missionSummary?.noneAutoExecuted, false);
  assert.equal(missionSummary?.allSimulatedDemo, false);
  assert.equal(missionSummary?.allNotConnected, false);
});
