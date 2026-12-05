import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueViolationSummary } from '../lib/ai/lhm/queue-violation-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns zero violations for an empty queue', () => {
  assert.deepEqual(buildQueueViolationSummary([]), {
    totalInspectedPackets: 0,
    safeDraftPacketCount: 0,
    unsafePacketCount: 0,
    nonDraftStatusCount: 0,
    connectedStatusCount: 0,
    nonSimulatedDemoCount: 0,
    bindingOfferCount: 0,
    autoExecutedCount: 0,
    missingHumanApprovalCount: 0,
    hasAnyViolations: false,
  });
});

test('reports all packets as safe drafts when no guardrails are violated', () => {
  const packets: readonly HumanApprovalPacket[] = [
    createDraftApprovalPacket({
      packetId: 'pkt-violation-safe-1101',
      companion: 'LHM',
      proposedAction: 'Leadership pilot draft summary',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    createDraftApprovalPacket({
      packetId: 'pkt-violation-safe-1102',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch preview',
      targetScope: 'apc-mcc/hermes-queue',
    }),
  ];

  const summary = buildQueueViolationSummary(packets);

  assert.equal(summary.totalInspectedPackets, 2);
  assert.equal(summary.safeDraftPacketCount, 2);
  assert.equal(summary.unsafePacketCount, 0);
  assert.equal(summary.hasAnyViolations, false);
});

test('tallies each guardrail violation without mutating the source queue', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-violation-safe-1103',
    companion: 'MISSION_INTELLIGENCE',
    proposedAction: 'Simulated registry inspection',
    targetScope: 'apc-mcc/knowledge-registry',
  });
  const multiFlagUnsafePacket: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-violation-unsafe-1104',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch guardrail stress test',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'APPLIED' as unknown as 'DRAFT',
    connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    isSimulatedDemo: false as unknown as true,
    isBindingOffer: true as unknown as false,
    autoExecuted: true as unknown as false,
    requiresHumanApproval: false as unknown as true,
  };
  const packets: readonly HumanApprovalPacket[] = [
    safePacket,
    multiFlagUnsafePacket,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueViolationSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.deepEqual(summary, {
    totalInspectedPackets: 2,
    safeDraftPacketCount: 1,
    unsafePacketCount: 1,
    nonDraftStatusCount: 1,
    connectedStatusCount: 1,
    nonSimulatedDemoCount: 1,
    bindingOfferCount: 1,
    autoExecutedCount: 1,
    missingHumanApprovalCount: 1,
    hasAnyViolations: true,
  });
});

test('inspects packets independently when packet IDs are duplicated', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate',
    companion: 'LHM',
    proposedAction: 'Safe draft',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueViolationSummary([safePacket, unsafePacket]);

  assert.equal(summary.safeDraftPacketCount, 1);
  assert.equal(summary.unsafePacketCount, 1);
  assert.equal(summary.autoExecutedCount, 1);
});
