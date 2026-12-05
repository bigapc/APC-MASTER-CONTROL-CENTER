import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { inspectApprovalPacket } from '../lib/ai/lhm/approval-packet-inspector.ts';

test('reports every guardrail for a safe draft packet', () => {
  const packet = createDraftApprovalPacket({
    packetId: 'pkt-safe-001',
    companion: 'LHM',
    proposedAction: 'Draft a review',
    targetScope: 'leadership',
  });

  assert.deepEqual(inspectApprovalPacket([packet], packet.packetId), {
    found: true,
    packetId: 'pkt-safe-001',
    isSafeDraftPacket: true,
    checks: {
      requiresHumanApproval: true,
      autoExecutedDisabled: true,
      simulatedDemoEnabled: true,
      bindingOfferDisabled: true,
      notConnected: true,
      draftOrPendingStatus: true,
      pendingHumanReview: true,
    },
  });
});

test('reports all guardrails as false when the packet is missing', () => {
  assert.deepEqual(inspectApprovalPacket([], 'missing-packet'), {
    found: false,
    packetId: 'missing-packet',
    isSafeDraftPacket: false,
    checks: {
      requiresHumanApproval: false,
      autoExecutedDisabled: false,
      simulatedDemoEnabled: false,
      bindingOfferDisabled: false,
      notConnected: false,
      draftOrPendingStatus: false,
      pendingHumanReview: false,
    },
  });
});

test('identifies individual guardrail violations in a found packet', () => {
  const packet = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-unsafe-001',
      companion: 'MISSION_INTELLIGENCE',
      proposedAction: 'Run a simulated check',
      targetScope: 'audit',
    }),
    requiresHumanApproval: false as unknown as true,
    autoExecuted: true as unknown as false,
    isSimulatedDemo: false as unknown as true,
    connectionStatus: 'CONNECTED' as unknown as 'NOT_CONNECTED',
    status: 'APPROVED' as unknown as 'PENDING_HUMAN_REVIEW',
  };

  const report = inspectApprovalPacket([packet], packet.packetId);

  assert.equal(report.found, true);
  assert.equal(report.isSafeDraftPacket, false);
  assert.deepEqual(report.checks, {
    requiresHumanApproval: false,
    autoExecutedDisabled: false,
    simulatedDemoEnabled: false,
    bindingOfferDisabled: true,
    notConnected: false,
    draftOrPendingStatus: false,
    pendingHumanReview: false,
  });
});
