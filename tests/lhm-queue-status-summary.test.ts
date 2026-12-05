import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraftApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';
import { buildQueueStatusSummary } from '../lib/ai/lhm/queue-status-summary.ts';
import type { HumanApprovalPacket } from '../lib/ai/lhm/approval-gate.ts';

test('returns no rows and zero totals for an empty queue', () => {
  assert.deepEqual(buildQueueStatusSummary([]), {
    rows: [],
    totalStatuses: 0,
    totalPackets: 0,
  });
});

test('sorts statuses and counts safety independently from status without mutating input', () => {
  const pendingSafeLhm = createDraftApprovalPacket({
    packetId: 'pkt-status-1401',
    companion: 'LHM',
    proposedAction: 'Leadership pilot draft review',
    targetScope: 'apc-mcc/leadership-pilot',
  });
  const archivedSafeLhm: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-status-1402',
      companion: 'LHM',
      proposedAction: 'Archived leadership review item',
      targetScope: 'apc-mcc/leadership-pilot',
    }),
    status: 'ARCHIVED',
  };
  const appliedUnsafeHermes: HumanApprovalPacket = {
    ...createDraftApprovalPacket({
      packetId: 'pkt-status-1403',
      companion: 'HERMES',
      proposedAction: 'Simulated dispatch guardrail check',
      targetScope: 'apc-mcc/hermes-queue',
    }),
    status: 'APPLIED',
    autoExecuted: true as unknown as false,
  };
  const packets: readonly HumanApprovalPacket[] = [
    pendingSafeLhm,
    appliedUnsafeHermes,
    archivedSafeLhm,
  ];
  const originalIds = packets.map((packet) => packet.packetId);

  const summary = buildQueueStatusSummary(packets);

  assert.deepEqual(
    packets.map((packet) => packet.packetId),
    originalIds,
  );
  assert.equal(summary.totalStatuses, 3);
  assert.equal(summary.totalPackets, 3);
  assert.deepEqual(
    summary.rows.map((row) => row.status),
    ['APPLIED', 'ARCHIVED', 'PENDING_HUMAN_REVIEW'],
  );
  assert.deepEqual(summary.rows, [
    {
      status: 'APPLIED',
      totalCount: 1,
      safeDraftCount: 0,
      unsafeCount: 1,
    },
    {
      status: 'ARCHIVED',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
    },
    {
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 1,
      safeDraftCount: 1,
      unsafeCount: 0,
    },
  ]);
});

test('inspects duplicate packet IDs independently', () => {
  const safePacket = createDraftApprovalPacket({
    packetId: 'pkt-duplicate-status',
    companion: 'LHM',
    proposedAction: 'Safe pending review',
    targetScope: 'leadership',
  });
  const unsafePacket: HumanApprovalPacket = {
    ...safePacket,
    autoExecuted: true as unknown as false,
  };

  const summary = buildQueueStatusSummary([safePacket, unsafePacket]);

  assert.deepEqual(summary.rows, [
    {
      status: 'PENDING_HUMAN_REVIEW',
      totalCount: 2,
      safeDraftCount: 1,
      unsafeCount: 1,
    },
  ]);
});
